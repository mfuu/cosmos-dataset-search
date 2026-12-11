"""Declarative op registry used to flatten annotation fields into metadata.

Each op is described by a :class:`OpSpec` holding its allowed keys, a
load-time validator and a per-video executor, so validation and execution
share a single source of truth.
"""

from __future__ import annotations

import json
import math
import re
from collections.abc import Callable
from dataclasses import dataclass
from typing import Any

from src.visual_search.common.constants import (
    MAX_METADATA_KEYS,
    MAX_METADATA_VALUE_LENGTH,
)

from .paths import extract_values, parse_path, template_paths

METADATA_SEPARATOR = " | "
MAX_FLATTENED_LABEL_FIELDS = 20
MAX_LABEL_FIELD_NAME_LENGTH = 48


@dataclass
class OpContext:
    """Mutable state shared by op handlers while flattening one annotation."""

    spec_name: str
    annotation: dict[str, Any]
    metadata: dict[str, Any]
    label_fields_added: int = 0


@dataclass(frozen=True)
class OpSpec:
    """Validation rules and executor for one ``ops`` entry."""

    keys: frozenset[str]
    validate: Callable[[dict[str, Any], str, int], None]
    apply: Callable[[Any, dict[str, Any], OpContext], Any]


def clip(value: Any, limit: int = MAX_METADATA_VALUE_LENGTH) -> str:
    """Clip a value to the metadata string limit accepted by the service."""
    text = "" if value is None else str(value)
    if len(text) <= limit:
        return text
    return text[: max(0, limit - 1)] + "…"


def non_empty(value: Any) -> bool:
    if value is None or value == {} or value == []:
        return False
    if isinstance(value, str):
        return bool(value.strip())
    return True


def _single_value(values: Any) -> Any:
    """Unwrap the single element produced by a scalar ``path`` resolution."""
    if isinstance(values, (list, tuple)) and len(values) == 1:
        return values[0]
    return values


def _unique(values: list[str]) -> list[str]:
    """Deduplicate strings while preserving their original order."""
    seen: set[str] = set()
    result: list[str] = []
    for value in values:
        if value and value not in seen:
            seen.add(value)
            result.append(value)
    return result


def stringify_label_value(value: Any) -> str:
    """Convert a label value into a compact, readable string."""
    if isinstance(value, str):
        return value
    if isinstance(value, (list, tuple)):
        return ",".join(stringify_label_value(item) for item in value)
    if isinstance(value, dict):
        return json.dumps(value, ensure_ascii=False, sort_keys=True)
    return str(value)


def _sanitize_label_key(key: str, metadata: dict[str, Any], prefix: str) -> str:
    """Build a Milvus-safe metadata field name from a label key."""
    cleaned = re.sub(r"[^0-9A-Za-z_]", "_", key).strip("_") or "value"
    if cleaned[0].isdigit():
        cleaned = f"_{cleaned}"
    name = f"{prefix}{cleaned[:MAX_LABEL_FIELD_NAME_LENGTH]}"
    candidate = name
    suffix = 2
    while candidate in metadata:
        candidate = f"{name}_{suffix}"
        suffix += 1
    return candidate


def add_metadata(metadata: dict[str, Any], name: str, value: Any) -> bool:
    """Add a metadata field without exceeding the field-count limit."""
    if name in metadata or len(metadata) >= MAX_METADATA_KEYS:
        return False
    metadata[name] = value
    return True


def _default_label_names(name: str) -> tuple[str, str]:
    base = name.removesuffix("s")
    return f"{base}_values", f"{base}_"


def _add_label_metadata(
    value: Any,
    op: dict[str, Any],
    spec_name: str,
    metadata: dict[str, Any],
    added_label_fields: int,
) -> tuple[Any, int]:
    """Write label-derived fields and return the raw label JSON value."""
    labels = [
        item for item in (value if isinstance(value, (list, tuple)) else [value]) if non_empty(item)
    ]
    if not labels:
        return None, added_label_fields

    default_values, default_prefix = _default_label_names(spec_name)
    values_field = str(op.get("values_field") or default_values)
    prefix = str(op.get("label_field_prefix") or default_prefix)

    label_values: list[str] = []
    label_fields: dict[str, list[str]] = {}
    for label in labels:
        if isinstance(label, dict):
            for key, item in label.items():
                text = stringify_label_value(item)
                if text:
                    label_values.append(text)
                    label_fields.setdefault(str(key), []).append(text)
        elif isinstance(label, (list, tuple)):
            for item in label:
                text = stringify_label_value(item)
                if text:
                    label_values.append(text)
        else:
            text = stringify_label_value(label)
            if text:
                label_values.append(text)

    unique_label_values = _unique(label_values)
    if unique_label_values:
        add_metadata(
            metadata,
            values_field,
            clip(METADATA_SEPARATOR.join(unique_label_values)),
        )

    for key in sorted(label_fields):
        if added_label_fields >= MAX_FLATTENED_LABEL_FIELDS:
            break
        field_name = _sanitize_label_key(key, metadata, prefix)
        if not add_metadata(
            metadata,
            field_name,
            clip(METADATA_SEPARATOR.join(_unique(label_fields[key]))),
        ):
            break
        added_label_fields += 1

    return json.dumps(labels, ensure_ascii=False, sort_keys=True), added_label_fields


def _validate_nothing(op: dict[str, Any], name: str, index: int) -> None:
    return None


def _validate_path_op(op: dict[str, Any], name: str, index: int) -> None:
    for path in template_paths(op.get("paths"), f"fields.{name}.paths"):
        parse_path(path)


def _validate_join_op(op: dict[str, Any], name: str, index: int) -> None:
    if "separator" in op and not isinstance(op["separator"], str):
        raise ValueError(f"Field {name!r} op #{index} separator must be a string")


def _validate_clip_op(op: dict[str, Any], name: str, index: int) -> None:
    max_chars = op.get("max")
    if max_chars is not None and (
        isinstance(max_chars, bool) or not isinstance(max_chars, int) or max_chars <= 0
    ):
        raise ValueError(f"Field {name!r} op #{index} max must be a positive integer")


def _validate_number_op(op: dict[str, Any], name: str, index: int) -> None:
    if "cast" in op and op["cast"] not in ("int", "float"):
        raise ValueError(f"Field {name!r} op #{index} cast must be 'int' or 'float'")


def _validate_labels_op(op: dict[str, Any], name: str, index: int) -> None:
    for key in ("values_field", "label_field_prefix"):
        if key in op and (not isinstance(op[key], str) or not op[key].strip()):
            raise ValueError(f"Field {name!r} op #{index} {key} must be a non-empty string")


def validate_field_ops(name: str, ops: list[dict[str, Any]]) -> None:
    """Validate op chains when the template loads, not once per video."""
    for index, op in enumerate(ops):
        if not isinstance(op, dict):
            raise TypeError(f"Field {name!r} op #{index} must be an object")

        op_name = op.get("op")
        spec = OP_SPECS.get(op_name) if isinstance(op_name, str) else None
        if spec is None:
            expected = ", ".join(OP_SPECS)
            raise ValueError(f"Field {name!r} op #{index} is invalid; expected one of {expected}")

        unknown = sorted(set(op) - spec.keys)
        if unknown:
            raise ValueError(
                f"Field {name!r} op #{index} has unsupported keys: {', '.join(unknown)}"
            )
        if index == 0 and op_name != "path":
            raise ValueError(f"Field {name!r} must start with a 'path' op")
        if index > 0 and op_name == "path":
            raise ValueError(f"Field {name!r} may only use 'path' as its first op")

        spec.validate(op, name, index)


def _apply_path_op(value: Any, op: dict[str, Any], ctx: OpContext) -> Any:
    return extract_values(
        ctx.annotation,
        template_paths(op.get("paths"), f"fields.{ctx.spec_name}.paths"),
    )


def _apply_count_op(value: Any, op: dict[str, Any], ctx: OpContext) -> Any:
    if isinstance(value, (list, tuple, set, dict)):
        return len(value)
    if isinstance(value, int) and not isinstance(value, bool):
        return value
    return 0


def _apply_first_op(value: Any, op: dict[str, Any], ctx: OpContext) -> Any:
    if isinstance(value, (list, tuple)) and value:
        return value[0]
    return value


def _apply_join_op(value: Any, op: dict[str, Any], ctx: OpContext) -> Any:
    separator = str(op.get("separator", METADATA_SEPARATOR))
    items = value if isinstance(value, (list, tuple)) else [value]
    return separator.join(str(item) for item in items if non_empty(item))


def _apply_json_op(value: Any, op: dict[str, Any], ctx: OpContext) -> Any:
    return json.dumps(value, ensure_ascii=False, sort_keys=True)


def _apply_bool_op(value: Any, op: dict[str, Any], ctx: OpContext) -> Any:
    value = _single_value(value)
    if isinstance(value, str):
        normalized = value.strip().lower()
        if normalized in ("true", "1", "yes", "y", "on"):
            return True
        if normalized in ("false", "0", "no", "n", "off", ""):
            return False
        return bool(normalized)
    return bool(value)


def _apply_number_op(value: Any, op: dict[str, Any], ctx: OpContext) -> Any:
    value = _single_value(value)
    cast = op.get("cast")
    target = cast or "float"
    try:
        number = int(value) if cast == "int" else float(value)
    except (TypeError, ValueError, OverflowError) as exc:
        raise ValueError(
            f"Field {ctx.spec_name!r} could not convert {value!r} to {target}"
        ) from exc
    if isinstance(number, float) and not math.isfinite(number):
        raise ValueError(f"Field {ctx.spec_name!r} could not convert {value!r} to {target}")
    return number


def _apply_clip_op(value: Any, op: dict[str, Any], ctx: OpContext) -> Any:
    return clip(value, int(op.get("max", MAX_METADATA_VALUE_LENGTH)))


def _apply_labels_op(value: Any, op: dict[str, Any], ctx: OpContext) -> Any:
    value, ctx.label_fields_added = _add_label_metadata(
        value, op, ctx.spec_name, ctx.metadata, ctx.label_fields_added
    )
    return value


OP_SPECS: dict[str, OpSpec] = {
    "path": OpSpec(
        keys=frozenset({"op", "paths"}),
        validate=_validate_path_op,
        apply=_apply_path_op,
    ),
    "count": OpSpec(
        keys=frozenset({"op"}),
        validate=_validate_nothing,
        apply=_apply_count_op,
    ),
    "first": OpSpec(
        keys=frozenset({"op"}),
        validate=_validate_nothing,
        apply=_apply_first_op,
    ),
    "join": OpSpec(
        keys=frozenset({"op", "separator"}),
        validate=_validate_join_op,
        apply=_apply_join_op,
    ),
    "json": OpSpec(
        keys=frozenset({"op"}),
        validate=_validate_nothing,
        apply=_apply_json_op,
    ),
    "bool": OpSpec(
        keys=frozenset({"op"}),
        validate=_validate_nothing,
        apply=_apply_bool_op,
    ),
    "number": OpSpec(
        keys=frozenset({"op", "cast"}),
        validate=_validate_number_op,
        apply=_apply_number_op,
    ),
    "clip": OpSpec(
        keys=frozenset({"op", "max"}),
        validate=_validate_clip_op,
        apply=_apply_clip_op,
    ),
    "labels": OpSpec(
        keys=frozenset({"op", "values_field", "label_field_prefix"}),
        validate=_validate_labels_op,
        apply=_apply_labels_op,
    ),
}
