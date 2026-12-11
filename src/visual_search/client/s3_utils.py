"""S3 URI helpers shared by client modules."""

from typing import Tuple


def is_s3_path(uri: str) -> bool:
    """Return whether a URI points to S3-compatible storage."""
    return uri.startswith("s3://")


def extract_s3_bucket_and_key(url: str) -> Tuple[str, str]:
    """Split ``s3://bucket/some/key`` into ``("bucket", "some/key")``."""
    assert is_s3_path(url), "URL must start with 's3://'"
    s3_path = url[5:]
    bucket, key = s3_path.split("/", 1)
    return bucket, key


def extract_s3_key_prefix(uri: str) -> str:
    """Return the key prefix of an S3 URI, without leading/trailing slashes."""
    assert is_s3_path(uri), "URL must start with 's3://'"
    remainder = uri[5:]
    return remainder.split("/", 1)[1].strip("/") if "/" in remainder else ""
