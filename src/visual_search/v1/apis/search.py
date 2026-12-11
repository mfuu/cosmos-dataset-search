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

import os
import re
from typing import Any, Dict, List, Optional

import requests
from fastapi import APIRouter, Body, HTTPException

from haystack import Document as HaystackDocument
from haystack import Pipeline
from src.haystack.components.milvus.document_store import (
    AUX_VECTOR_FIELD,
    VECTOR_FIELD,
)

from ...common.apis.collections import GetCollectionModel, GetPipeline, pipeline_handler
from ...common.db_models import list_collections
from ...common.models import (
    Collection,
    MimeType,
    RadiusSearch,
    RetrievalQuery,
    RetrievedDocument,
    SearchRequest,
    SearchResponse,
    TextQuery,
    WeightedTextQuery,
)
from ...common.pipelines import (
    EnabledPipeline,
    run_query_pipeline,
    run_weighted_query_pipeline,
)
from ...logger import logger
from .document_indexing import create_safe_name
from .query_processing import process_query
from .s3_utils import get_custom_aws_credentials, get_presigned_url

router = APIRouter()


def _is_text_query(query: Any) -> bool:
    """Check if a query is a text or weighted text query."""
    if isinstance(query, (list, tuple)):
        return bool(query) and all(isinstance(q, (TextQuery, WeightedTextQuery)) for q in query)
    return isinstance(query, (TextQuery, WeightedTextQuery))


def _run_candidates(
    query_pipeline: Pipeline,
    query_pipeline_inputs: Any,
    query: Any,
    *,
    index_name: str,
    search_params: Dict[str, Any],
    filters: Any,
    top_k: int,
    reconstruct: bool,
    clf: Any,
    anns_field: Optional[str] = None,
) -> List[HaystackDocument]:
    """Run one retrieval branch against a given Milvus collection."""
    is_weighted_batch = isinstance(query, list) and all(
        isinstance(q, WeightedTextQuery) for q in query
    )
    if is_weighted_batch:
        return run_weighted_query_pipeline(
            query_pipeline,
            query_pipeline_inputs,
            queries=query,
            index_name=index_name,
            search_params=search_params,
            filters=filters,
            top_k=top_k,
            reconstruct=reconstruct,
            clf=clf,
            anns_field=anns_field,
        )
    return run_query_pipeline(
        query_pipeline,
        query_pipeline_inputs,
        query=query,
        index_name=index_name,
        search_params=search_params,
        filters=filters,
        top_k=top_k,
        reconstruct=reconstruct,
        clf=clf,
        anns_field=anns_field,
    )


def _fuse_weighted_scores(
    video_docs: List[HaystackDocument],
    aux_docs: List[HaystackDocument],
    *,
    top_k: int,
    aux_weight: float = 1.0,
) -> List[HaystackDocument]:
    """Fuse video and auxiliary scores into one ranked list.

    Both branches search different vector fields on the same entities. Each
    document id appears at most once per branch, so the fused score is a
    weighted sum of its video and auxiliary similarities.
    """
    by_id: Dict[str, HaystackDocument] = {}
    video_scores: Dict[str, float] = {}
    aux_scores: Dict[str, float] = {}

    for doc in video_docs:
        if doc.score is None:
            continue
        by_id.setdefault(doc.id, doc)
        video_scores[doc.id] = float(doc.score)

    for doc in aux_docs:
        if doc.score is None:
            continue
        by_id.setdefault(doc.id, doc)
        aux_scores[doc.id] = float(doc.score)

    divisor = 1.0 + aux_weight
    fused_scores: Dict[str, float] = {}
    for doc_id in by_id:
        video_score = video_scores.get(doc_id, 0.0)
        aux_score = aux_scores.get(doc_id, 0.0)
        fused_scores[doc_id] = (video_score + aux_weight * aux_score) / divisor

    ranked = sorted(
        by_id.values(),
        key=lambda d: fused_scores[d.id],
        reverse=True,
    )
    for doc in ranked:
        doc.score = fused_scores[doc.id]
    return ranked[:top_k]


def _create_cdn_asset(collection, doc, media_cdn_route):
    presigned_url = None
    # storage-template: substitution and presigning required
    storage_template = collection.tags.get("storage-template", "none")
    match = re.search(r"\{\{(\w+)\}\}", storage_template)
    if match:
        key = match.group(1)
        url = storage_template.replace(f"{{{{{key}}}}}", doc.meta[key])
        # storage-secrets: cdn required

        storage_secrets = collection.tags.get("storage-secrets")
        if storage_secrets:
            offset = int(doc.meta.get("byte_offset", 0))
            size = int(doc.meta.get("byte_size", 0))
            request_json = {
                "s3_url": url,
                "storage_secrets": storage_secrets,
                "pipeline": collection.pipeline,
            }
            if size:
                request_json["byte_range"] = [offset, offset + size]
            cdn_route = f"{media_cdn_route}/create_asset"
            response = requests.post(cdn_route, json=request_json)
            presigned_url = response.json()
    return presigned_url


@router.post(
    "/collections/{collection_id}/search",
    responses={
        200: {
            "description": "Search results across specified collection.",
        },
        400: {
            "description": (
                "Invalid input (e.g., missing query, collections, or invalid top_k value)."
            )
        },
        422: {"description": "Invalid search parameters."},
        404: {"description": "Collection does not exist."},
    },
    tags=["Retrieval"],
    summary="Search within a collection",
    operation_id="search_collection",
)
async def search(
    collection: Collection = GetCollectionModel,
    pipeline: EnabledPipeline = GetPipeline,
    search_post_request: SearchRequest = Body(None, description=""),
) -> SearchResponse:
    """Search for documents in the specified collection."""
    # todo: revalidate that collection.pipeline is still configured for this instance
    #  of the service. if it's not, the collection is useless.
    query_pipeline: Pipeline = pipeline.query_pipeline
    query_pipeline_inputs = pipeline.query_pipeline_inputs

    index_name = create_safe_name(collection.id)
    resolved_queries = await process_query(search_post_request.query, collection, query_pipeline)

    # Video and auxiliary vectors live on the same entities in different
    # fields. Text queries search both fields and fuse their scores;
    # other query types search only the video field.
    fusion_enabled = _is_text_query(resolved_queries)
    retrieved_documents: List[HaystackDocument] = _run_candidates(
        query_pipeline,
        query_pipeline_inputs,
        query=resolved_queries,
        index_name=index_name,
        search_params=search_post_request.search_params,
        filters=search_post_request.filters,
        top_k=search_post_request.top_k,
        reconstruct=search_post_request.reconstruct,
        clf=search_post_request.clf,
        anns_field=VECTOR_FIELD,
    )

    if fusion_enabled:
        aux_documents = _run_candidates(
            query_pipeline,
            query_pipeline_inputs,
            query=resolved_queries,
            index_name=index_name,
            search_params=search_post_request.search_params,
            filters=search_post_request.filters,
            top_k=search_post_request.top_k,
            reconstruct=search_post_request.reconstruct,
            clf=search_post_request.clf,
            anns_field=AUX_VECTOR_FIELD,
        )
        retrieved_documents = _fuse_weighted_scores(
            retrieved_documents,
            aux_documents,
            top_k=search_post_request.top_k,
            aux_weight=float(os.getenv("CDS_AUX_SCORE_WEIGHT", "1.0")),
        )

    media_cdn_route = os.getenv("VIUS_CDN_ENDPOINT", None)
    retrievals = []
    storage_secrets = collection.tags.get("storage-secrets", None) if collection.tags else None
    storage_template = collection.tags.get("storage-template", None) if collection.tags else None
    credentials = None
    if storage_secrets is not None:
        credentials = (
            await get_custom_aws_credentials(
                storage_secrets,
            )
            if storage_secrets
            else None
        )
    for doc in retrieved_documents[: search_post_request.top_k]:
        presigned_url = None
        if search_post_request.generate_asset_url and collection.tags:
            if media_cdn_route:
                try:
                    presigned_url = _create_cdn_asset(collection, doc, media_cdn_route)
                except Exception as e:
                    logger.error("No asset available for this document.")
                    logger.error(e)
            else:
                try:
                    # Waabi force presigned_url retrieval
                    # Subsitute and presign
                    storage_template = collection.tags.get("storage-template", "none")
                    match = re.search(r"\{\{(\w+)\}\}", storage_template)
                    if match:
                        key = match.group(1)
                        url = storage_template.replace(f"{{{{{key}}}}}", doc.meta[key])
                        presigned_url_obj = await get_presigned_url(url, credentials)
                        presigned_url = presigned_url_obj.presigned_url
                except Exception as e:
                    logger.error("No asset available for this document.")
                    logger.error(e)
                    presigned_url = None
        mime_type = doc.meta.pop("mime_type", MimeType.TEXT.value)
        retrievals.append(
            RetrievedDocument(
                id=doc.id,
                collection_id=collection.id,
                asset_url=presigned_url,
                content=doc.content or "",
                score=doc.score,
                metadata=doc.meta,
                mime_type=mime_type,
                embedding=doc.embedding,
            )
        )
    logger.info(f"Returning {len(retrievals)} documents.")
    return SearchResponse(retrievals=retrievals)


@router.post(
    "/retrieval",
    responses={
        200: {
            "description": "Search results across multiple collections.",
        },
        400: {
            "description": (
                "Invalid input "
                "(e.g., missing query, collections, invalid params, or payload_keys value)."
            )
        },
        422: {"description": "Invalid search parameters."},
        404: {"description": "Invalid collection specified"},
    },
    tags=["Retrieval"],
    summary="Retrieve results from multiple collections",
    operation_id="retrieval",
)
async def retrieval(
    retrieval_query: RetrievalQuery = Body(...),
):
    # Radius search not supported
    if isinstance(retrieval_query.params, RadiusSearch):
        raise HTTPException(
            status_code=422,
            detail="Radius search is currently not implemented.",
        )
    # Gather the collections that will be used by the pipelines
    # In the search function
    all_retrievals = []
    lookup = list_collections()
    collections = [c for c in lookup if c.id in retrieval_query.collections]
    search_request = SearchRequest(
        query=retrieval_query.query,
        top_k=retrieval_query.params.nb_neighbors,
        filters=retrieval_query.params.filters,
        search_params=retrieval_query.params.search_params,
        generate_asset_url=retrieval_query.generate_asset_url,
        reconstruct=retrieval_query.params.reconstruct,
    )
    # Gather the pipelines
    pipelines = [pipeline_handler(collection) for collection in collections]
    # Query the search endpoint
    for collection, pipeline in zip(collections, pipelines):
        search_response = await search(collection, pipeline, search_request)
        all_retrievals.extend(search_response.retrievals)

    # Rerank if pipelines all the same type or error
    if retrieval_query.rerank and len(all_retrievals) > 1:
        if len(set(pipeline.id for pipeline in pipelines)) == 1:
            all_retrievals.sort(reverse=True)
        else:
            raise HTTPException(
                status_code=400,
                detail="Re-ranking is not supported for mixed pipelines.",
            )

    # Handle payload keys
    if retrieval_query.payload_keys is None:
        # Return all metadata keys
        pass
    elif retrieval_query.payload_keys == []:
        # Return no metadata keys
        for retrieval in all_retrievals:
            retrieval.metadata = {}
    else:
        # Validate that all keys are valid, and delete all others

        # Delete all the metadata keys except those specified by payload_keys
        # This approach really doesn't scale - if we're returning 10,000 rows
        # then there'll be substantial time just checking on payload keys,
        # possibly more time than is spent transmitting them.
        # This is the kind of logic that should be pushed down to the database
        # layer, where it can be done in a single operation, or be done using
        # a cudf-backed database for much more performance. Right now the
        # results are a dictionary returned by the pipeline, so improving
        # performance is a more serious refactor.

        for retrieval in all_retrievals:
            new_meta = {}
            for key in retrieval_query.payload_keys if retrieval_query.payload_keys else []:
                if key not in retrieval.metadata:
                    raise HTTPException(
                        status_code=400,
                        detail=f"Key {key} not found in metadata.",
                    )
                new_meta[key] = retrieval.metadata[key]
            retrieval.metadata = new_meta

    return SearchResponse(retrievals=all_retrievals)
