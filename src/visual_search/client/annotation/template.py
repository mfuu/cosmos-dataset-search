"""Annotation template parsing, validation and mtime/size-based caching."""

from __future__ import annotations

import json
import logging
import math
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from .ops import validate_field_ops
from .paths import template_paths

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class FieldSpec:
    """One metadata field defined as a declarative operation chain."""

    name: str
    ops: tuple[dict[str, Any], ...]


@dataclass(frozen=True)
class Template:
    """Generic field definitions loaded from a user-provided template file."""

    path: Path
    signature: tuple[int, int]
    annotation_patterns: tuple[str, ...]
    fields: tuple[FieldSpec, ...]
    search_fields: tuple[tuple[str, float], ...]
    annotation_root: str | None = None


def _template_search_weight(value: Any) -> float:
    if isinstance(value, bool):
        raise ValueError("search_fields weights must be finite, non-negative numbers")
    try:
        weight = float(value)
    except (TypeError, ValueError) as exc:
        raise ValueError("search_fields weights must be finite, non-negative numbers") from exc
    if not math.isfinite(weight) or weight < 0:
        raise ValueError("search_fields weights must be finite, non-negative numbers")
    return weight


def _template_search_fields(value: Any) -> tuple[tuple[str, float], ...]:
    """Parse ``search_fields`` as ``field -> weight`` pairs from a template."""
    if value is None or value == "" or value == {} or value == []:
        return ()

    if isinstance(value, str) and value.strip():
        return ((value.strip(), 1.0),)

    if isinstance(value, dict) and value:
        fields: list[tuple[str, float]] = []
        for name, weight in value.items():
            if not isinstance(name, str) or not name.strip():
                raise ValueError("search_fields keys must be non-empty strings")
            fields.append((name.strip(), _template_search_weight(weight)))
        return tuple(fields)

    if isinstance(value, (list, tuple)) and value:
        fields = []
        for item in value:
            if isinstance(item, str) and item.strip():
                fields.append((item.strip(), 1.0))
            elif (
                isinstance(item, dict)
                and isinstance(item.get("name"), str)
                and item["name"].strip()
            ):
                fields.append(
                    (
                        item["name"].strip(),
                        _template_search_weight(item.get("weight", 1.0)),
                    )
                )
            else:
                raise ValueError("search_fields entries must be strings or {name, weight}")
        return tuple(fields)

    raise ValueError("Template field 'search_fields' must be a field name, dict or list")


def _template_fields(value: Any) -> tuple[FieldSpec, ...]:
    """Parse the generic ``fields`` mapping from a template."""
    if not isinstance(value, dict) or not value:
        raise ValueError("Template field 'fields' must be a non-empty object")

    specs: list[FieldSpec] = []
    for name, spec in value.items():
        if not isinstance(name, str) or not name.strip():
            raise ValueError("fields keys must be non-empty strings")
        if not isinstance(spec, dict):
            raise ValueError(f"Field {name!r} must be an object")

        ops = spec.get("ops")
        if not isinstance(ops, list) or not ops:
            raise ValueError(f"Field {name!r} must define a non-empty 'ops' list")
        field_name = name.strip()
        validate_field_ops(field_name, ops)

        specs.append(FieldSpec(name=field_name, ops=tuple(ops)))
    return tuple(specs)


def _parse_template(template_path: Path, signature: tuple[int, int]) -> Template:
    """Parse and validate a template file into a :class:`Template`."""
    with template_path.open("r", encoding="utf-8") as fp:
        data = json.load(fp)
    if not isinstance(data, dict):
        raise TypeError(f"Annotation template must be a JSON object: {template_path}")

    root_value = data.get("annotation_root")
    annotation_root = None
    if root_value:
        root_path = Path(str(root_value)).expanduser()
        if not root_path.is_absolute():
            root_path = template_path.parent / root_path
        annotation_root = str(root_path.resolve())

    return Template(
        path=template_path,
        signature=signature,
        annotation_patterns=template_paths(data.get("annotation_pattern"), "annotation_pattern"),
        fields=_template_fields(data.get("fields")),
        search_fields=_template_search_fields(data.get("search_fields")),
        annotation_root=annotation_root,
    )


class TemplateLoader:
    """Load annotation templates, reusing a cached instance until the file changes."""

    def __init__(self) -> None:
        self._cache: Template | None = None

    def load(self, path: str | Path | None) -> Template | None:
        if not path:
            return None

        template_path = Path(path).expanduser()
        if not template_path.is_file():
            raise FileNotFoundError(f"Annotation template not found: {template_path}")
        template_path = template_path.resolve()

        stat = template_path.stat()
        signature = (stat.st_mtime_ns, stat.st_size)
        cached = self._cache
        if cached is not None and cached.path == template_path and cached.signature == signature:
            return cached

        template = _parse_template(template_path, signature)
        self._cache = template
        logger.info("Loaded annotation template from %s", template_path)
        return template


_template_loader = TemplateLoader()


def load_template(
    template: str | Path | Template | None = None,
) -> Template | None:
    """Resolve a template argument; ``None`` means annotation processing is disabled.

    Accepts a template path, or a pre-parsed :class:`Template`
    instance (returned as-is).
    """
    if isinstance(template, Template):
        return template
    return _template_loader.load(template)
