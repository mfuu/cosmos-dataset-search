"""Normalize queries before they reach the embedding pipeline."""

from __future__ import annotations

import os
import re
from typing import Any, Final, List

from fastapi import HTTPException

from haystack import Pipeline
from src.haystack.components.milvus.document_store import MilvusDocumentStore
from src.visual_search.common.models import Collection, VideoQuery
from src.visual_search.common.pipelines import get_document_stores
from src.visual_search.logger import logger

from .s3_utils import get_presigned_url
from .utils.milvus_utils import create_safe_name

CDSDOC_URI_SCHEME: Final[str] = "cdsdoc://"


async def _resolve_video_query(
    query: Any,
    collection: Collection,
    query_pipeline: Pipeline,
) -> Any:
    """Resolve indexed-video references into fresh presigned video URLs."""
    endpoint_url = os.getenv("CDS_RESIGN_ENDPOINT_URL") or os.getenv("AWS_ENDPOINT_URL")
    is_list = isinstance(query, (list, tuple))
    items = list(query) if is_list else [query]
    resolved: List[Any] = []
    changed = False
    for item in items:
        if not isinstance(item, VideoQuery) or not item.video.startswith(CDSDOC_URI_SCHEME):
            resolved.append(item)
            continue

        document_id = item.video[len(CDSDOC_URI_SCHEME) :].strip()
        if not document_id:
            raise HTTPException(
                status_code=422,
                detail="cdsdoc URI must contain a document reference",
            )

        index_name = create_safe_name(collection.id)
        found = None
        for document_store in get_document_stores(query_pipeline):
            if not isinstance(document_store, MilvusDocumentStore):
                continue
            for field in ("meta.source_id", "meta.filename", "id"):
                documents = document_store.filter_documents(
                    collection_name=index_name,
                    filters={"field": field, "operator": "==", "value": document_id},
                )
                if documents:
                    found = documents[0]
                    break
            if found is not None:
                break

        if found is None:
            raise HTTPException(
                status_code=404,
                detail=f"Indexed video document '{document_id}' was not found",
            )

        storage_template = (collection.tags or {}).get("storage-template")
        if not storage_template:
            raise HTTPException(
                status_code=422,
                detail="Collection has no storage-template for video lookup",
            )
        match = re.search(r"\{\{(\w+)\}\}", storage_template)
        if not match:
            raise HTTPException(
                status_code=422,
                detail="storage-template does not contain a placeholder",
            )

        placeholder = match.group(1)
        if placeholder not in found.meta:
            raise HTTPException(
                status_code=422,
                detail=f"Indexed document is missing metadata field '{placeholder}'",
            )

        s3_url = storage_template.replace(f"{{{{{placeholder}}}}}", str(found.meta[placeholder]))
        presigned = await get_presigned_url(s3_url, None, endpoint_url)
        resolved.append(VideoQuery(video=presigned.presigned_url))
        changed = True

        logger.info(f"Resolved cdsdoc reference {document_id} for video query")

    if not changed:
        return query
    return resolved if is_list else resolved[0]


async def process_query(
    query: Any,
    collection: Collection,
    query_pipeline: Pipeline,
) -> Any:
    """Process queries before they reach the embedding pipeline.

    Dispatches to specific handlers based on query content.
    """
    return await _resolve_video_query(query, collection, query_pipeline)
