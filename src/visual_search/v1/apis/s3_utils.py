# SPDX-FileCopyrightText: Copyright (c) 2025 NVIDIA CORPORATION & AFFILIATES. All rights reserved.
# SPDX-License-Identifier: Apache-2.0
#
# Licensed under the Apache License, Version 2.0 (the "License");
# you may not use this file except in compliance with the License.
# You may obtain a copy of the License at
#
#     http://www.apache.org/licenses/LICENSE-2.0
#
# Unless required by applicable law or agreed to in writing, software
# distributed under the License is distributed on an "AS IS" BASIS,
# WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
# See the License for the specific language governing permissions and
# limitations under the License.

"""S3 client, credentials and presigned URL helpers."""

from __future__ import annotations

import os
from typing import Dict, Final, Optional

import boto3
from botocore.client import BaseClient
from botocore.config import Config
from fastapi import HTTPException
from pydantic import BaseModel

from src.visual_search.common.exceptions import SecretsNotFoundError

from .k8s_secrets import get_k8s_secret
from .nvcf_file_based_secrets_manager import NVCFFileBasedSecretsManager

PRESIGNED_TIMEOUT: Final[int] = 3600


class PresignedUrl(BaseModel):
    presigned_url: str


def create_s3_client(
    config: Config,
    credentials: Optional[Dict[str, str]],
    endpoint_url: Optional[str] = None,
) -> BaseClient:
    """Get s3 client based on environment variables or an explicit endpoint."""
    if credentials is not None:
        kwargs = {
            "aws_access_key_id": credentials.get("aws_access_key_id", ""),
            "aws_secret_access_key": credentials.get("aws_secret_access_key", ""),
            "region_name": credentials.get("aws_region"),
            "config": config,
        }
        endpoint = endpoint_url or credentials.get("endpoint_url")
        if endpoint:
            kwargs["endpoint_url"] = endpoint
        return boto3.client("s3", **kwargs)
    if endpoint_url:
        return boto3.client("s3", endpoint_url=endpoint_url, config=config)
    return boto3.client("s3", config=config)


def bucket_and_key(s3_url: str) -> Dict[str, str]:
    """Extract bucket and key from an s3 URL."""
    if not s3_url.startswith("s3://"):
        raise HTTPException(status_code=400, detail="The s3_url must start with 's3://'")
    bucket, key = s3_url[5:].split("/", 1)
    return {"Bucket": bucket, "Key": key}


async def get_custom_aws_credentials(storage_secrets: str) -> Dict[str, str]:
    """Get decrypted secrets from either NVCF or Kubernetes."""
    if os.environ.get("NGC_SECRETS_FILE_PATH"):
        manager = NVCFFileBasedSecretsManager()
        secret_data = manager.get_secrets()
        if secret_data is None:
            raise SecretsNotFoundError("Secrets not found!")
        return secret_data

    try:
        return get_k8s_secret(storage_secrets, namespace="default")
    except Exception as e:
        raise type(e)(
            f"Failed to retrieve Kubernetes secret '{storage_secrets}' in namespace 'default'. "
            f"Error: {str(e)}"
        ) from e


async def get_presigned_url(
    s3_url: str,
    credentials: Optional[Dict[str, str]] = None,
    endpoint_url: Optional[str] = None,
) -> PresignedUrl:
    """Get a presigned URL for an s3 URL."""
    params = bucket_and_key(s3_url)
    aws_region_name = (
        os.getenv("AWS_REGION", None) if credentials is None else credentials["aws_region"]
    )
    config = Config(
        region_name=aws_region_name,
        signature_version="s3v4",
        retries={"max_attempts": 10},
        s3={"addressing_style": "path"},
    )
    s3_client = create_s3_client(config, credentials, endpoint_url)
    try:
        presigned_url = s3_client.generate_presigned_url(
            "get_object", Params=params, ExpiresIn=PRESIGNED_TIMEOUT
        )
        return PresignedUrl(presigned_url=presigned_url)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e)) from e
