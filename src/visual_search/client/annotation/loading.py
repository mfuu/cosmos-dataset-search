"""Annotation file discovery and loading from a local root or S3."""

from __future__ import annotations

import json
import logging
import re
from pathlib import Path, PurePosixPath
from typing import Any

from src.visual_search.client.s3_utils import is_s3_path

from .template import Template, load_template

try:
    from botocore.exceptions import ClientError
except ImportError:
    ClientError = Exception

logger = logging.getLogger(__name__)

_TEMPLATE_VAR_RE = re.compile(r"\{([A-Za-z_][A-Za-z0-9_]*)\}")


def _video_variables(video_path: str | Path, relative_to: str | None = None) -> dict[str, str]:
    """Variables available to annotation file regex patterns in a template."""
    path = PurePosixPath(str(video_path).replace("\\", "/"))
    full_path = path.as_posix()
    relative_path = full_path

    if relative_to:
        prefix = str(relative_to).replace("\\", "/").strip("/")
        if prefix:
            if relative_path.startswith(prefix + "/"):
                relative_path = relative_path[len(prefix) + 1 :]
            elif relative_path == prefix:
                relative_path = ""

    return {
        "video_stem": path.stem,
        "video_filename": path.name,
        "video_suffix": path.suffix.lstrip("."),
        "video_parent": path.parent.as_posix().rstrip("/"),
        "video_path": full_path,
        "video_relative_path": relative_path,
    }


def _compile_annotation_patterns(
    template: Template, variables: dict[str, str]
) -> list[re.Pattern[str]]:
    """Expand template variables and compile annotation file regex patterns."""

    def expand(pattern: str) -> str:
        def replace(match: re.Match[str]) -> str:
            name = match.group(1)
            if name not in variables:
                raise ValueError(
                    f"Unknown template variable {{{name}}} in annotation file pattern {pattern!r}"
                )
            return re.escape(variables[name])

        return _TEMPLATE_VAR_RE.sub(replace, pattern)

    return [re.compile(expand(pattern)) for pattern in template.annotation_patterns]


def _matches_annotation_pattern(relative_path: str, patterns: list[re.Pattern[str]]) -> bool:
    return any(pattern.fullmatch(relative_path) for pattern in patterns)


def _list_local_files(root: Path) -> list[str]:
    """List files under a local annotation root as relative POSIX paths."""
    return [path.relative_to(root).as_posix() for path in sorted(root.rglob("*")) if path.is_file()]


def _list_s3_keys(s3_client: Any, bucket: str, prefix: str) -> list[str]:
    """List object keys under a prefix."""
    keys: list[str] = []
    continuation_token: str | None = None
    while True:
        params: dict[str, Any] = {"Bucket": bucket, "Prefix": prefix}
        if continuation_token:
            params["ContinuationToken"] = continuation_token
        response = s3_client.list_objects_v2(**params)
        keys.extend(obj["Key"] for obj in response.get("Contents", []))
        if not response.get("IsTruncated"):
            break
        continuation_token = response.get("NextContinuationToken")
        if not continuation_token:
            break

    return keys


def _load_annotation_from_local(
    video_uri: str,
    annotation_root: str | Path,
    template: str | Path | Template | None = None,
) -> dict[str, Any] | None:
    """Load an annotation file from a local root matched by the template regex."""
    active_template = load_template(template)
    if active_template is None:
        return None

    if not is_s3_path(video_uri):
        raise ValueError(f"Expected an S3 URI, got {video_uri!r}")

    root = Path(annotation_root).expanduser().resolve()
    if not root.is_dir():
        raise NotADirectoryError(f"Annotation root not found: {root}")

    _, video_key = video_uri[5:].split("/", 1)
    patterns = _compile_annotation_patterns(active_template, _video_variables(video_key))
    for relative in _list_local_files(root):
        if not _matches_annotation_pattern(relative, patterns):
            continue

        path = root / Path(relative)
        try:
            with path.open("r", encoding="utf-8") as fp:
                annotation = json.load(fp)
        except (UnicodeDecodeError, json.JSONDecodeError) as exc:
            raise ValueError(f"Invalid annotation JSON at {path}") from exc

        if not isinstance(annotation, dict):
            raise TypeError(f"Annotation at {path} must be a JSON object")

        return annotation
    return None


def _load_annotation_from_s3(
    video_uri: str,
    s3_client: Any,
    s3_key_prefix: str | None = None,
    template: str | Path | Template | None = None,
) -> dict[str, Any] | None:
    """Load an annotation file matched by the template's annotation file regex."""
    active_template = load_template(template)
    if active_template is None:
        return None
    if not is_s3_path(video_uri):
        raise ValueError(f"Expected an S3 URI, got {video_uri!r}")

    bucket, video_key = video_uri[5:].split("/", 1)
    prefix = (
        s3_key_prefix.strip("/")
        if s3_key_prefix is not None
        else PurePosixPath(video_key).parent.as_posix().rstrip("/")
    )
    if prefix and not prefix.endswith("/"):
        prefix += "/"

    patterns = _compile_annotation_patterns(
        active_template,
        _video_variables(video_key, relative_to=prefix.rstrip("/") or None),
    )
    for key in _list_s3_keys(s3_client, bucket, prefix):
        if prefix and not key.startswith(prefix):
            continue

        relative = key[len(prefix) :] if prefix else key
        if not _matches_annotation_pattern(relative, patterns):
            continue

        try:
            response = s3_client.get_object(Bucket=bucket, Key=key)
        except ClientError as exc:
            logger.debug(f"Could not read annotation s3://{bucket}/{key}: {exc}")
            continue

        body = response.get("Body")
        if body is None:
            continue

        try:
            annotation = json.loads(body.read())
        except (UnicodeDecodeError, json.JSONDecodeError) as exc:
            raise ValueError(f"Invalid annotation JSON at s3://{bucket}/{key}") from exc
        if not isinstance(annotation, dict):
            raise TypeError(f"Annotation at s3://{bucket}/{key} must be a JSON object")
        return annotation
    return None


def load_annotation(
    video_uri: str,
    s3_client: Any,
    s3_key_prefix: str | None = None,
    template: str | Path | Template | None = None,
) -> dict[str, Any] | None:
    """Load annotation from the source declared in the template."""
    active_template = load_template(template)
    if active_template is None:
        return None

    if active_template.annotation_root:
        return _load_annotation_from_local(
            video_uri,
            active_template.annotation_root,
            template=active_template,
        )

    return _load_annotation_from_s3(
        video_uri,
        s3_client,
        s3_key_prefix=s3_key_prefix,
        template=active_template,
    )
