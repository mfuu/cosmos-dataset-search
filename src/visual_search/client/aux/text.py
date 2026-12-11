"""Flatten aux documents into service-bounded metadata fields."""

from __future__ import annotations

from pathlib import Path
from typing import Any

from src.visual_search.common.constants import MAX_METADATA_KEYS

from .ops import (
    OP_SPECS,
    OpContext,
    add_metadata,
    clip,
    non_empty,
    stringify_label_value,
)
from .template import Template, load_template


def _flatten_aux(
    aux: dict[str, Any],
    template: str | Path | Template | None = None,
) -> dict[str, Any]:
    """Flatten aux fields declared in the template into scalar metadata.

    Each field spec defines an ``ops`` chain starting with ``path``. The output
    obeys the service limits (``MAX_METADATA_KEYS`` keys and
    ``MAX_METADATA_VALUE_LENGTH`` characters per string value). Without a
    template, no aux fields are produced.
    """
    active_template = load_template(template)
    if active_template is None:
        return {}

    if not isinstance(aux, dict):
        raise TypeError("Aux must be a JSON object")

    metadata: dict[str, Any] = {}
    context = OpContext(spec_name="", aux=aux, metadata=metadata)

    for spec in active_template.fields:
        if len(metadata) >= MAX_METADATA_KEYS:
            break
        context.spec_name = spec.name

        value: Any = None
        for op in spec.ops:
            # Ops are validated at template load time; the registry is complete.
            handler = OP_SPECS[op["op"]].apply
            value = handler(value, op, context)

        if value is not None:
            add_metadata(
                metadata,
                spec.name,
                clip(value) if isinstance(value, str) else value,
            )

    return {key: value for key, value in metadata.items() if non_empty(value)}


def weighted_field_texts(
    aux: dict[str, Any],
    template: str | Path | Template | None = None,
) -> list[tuple[str, str, float]]:
    """Return ``(field_name, text, weight)`` tuples to embed separately.

    Each field declared in the template's ``search_fields`` is embedded on its
    own so the weight can be applied at vector level. Falls back to all
    flattened aux fields with weight 1.0 when no search fields are declared.
    """
    metadata = _flatten_aux(aux, template=template)
    active_template = load_template(template)
    if active_template is not None and active_template.search_fields:
        weighted = active_template.search_fields
    else:
        weighted = [(name, 1.0) for name in metadata]

    result: list[tuple[str, str, float]] = []
    for name, weight in weighted:
        value = metadata.get(name)
        if non_empty(value):
            result.append((name, stringify_label_value(value), weight))
    return result
