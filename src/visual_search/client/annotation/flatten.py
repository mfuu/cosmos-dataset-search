"""Flatten annotation documents into service-bounded metadata fields."""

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


def _flatten_annotation(
    annotation: dict[str, Any],
    template: str | Path | Template | None = None,
) -> dict[str, Any]:
    """Flatten annotation fields declared in the template into scalar metadata.

    Each field spec defines an ``ops`` chain starting with ``path``. The output
    obeys the service limits (``MAX_METADATA_KEYS`` keys and
    ``MAX_METADATA_VALUE_LENGTH`` characters per string value). Without a
    template, no annotation fields are produced.
    """
    active_template = load_template(template)
    if active_template is None:
        return {}

    if not isinstance(annotation, dict):
        raise TypeError("Annotation must be a JSON object")

    metadata: dict[str, Any] = {}
    context = OpContext(spec_name="", annotation=annotation, metadata=metadata)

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


def embedding_text(
    annotation: dict[str, Any],
    template: str | Path | Template | None = None,
) -> str:
    """Build the single text passed to CE1 when indexing an annotation.

    Includes the fields declared in the template's ``search_fields`` (in that
    order). ``search_fields`` weights are parsed for compatibility but do not
    affect the text: CE1 embeds the concatenated text as a whole. Falls back to
    all flattened annotation fields when no search fields are declared.
    """
    metadata = _flatten_annotation(annotation, template=template)
    active_template = load_template(template)
    if active_template is not None and active_template.search_fields:
        names = [name for name, _ in active_template.search_fields]
    else:
        names = list(metadata)
    parts: list[str] = []
    for name in names:
        value = metadata.get(name)
        if non_empty(value):
            parts.append(f"{name}: {stringify_label_value(value)}")
    return "\n".join(parts)
