"""Aux utilities: template-driven loading and embedding-text flattening."""

from .loading import load_aux_data
from .template import load_template
from .text import weighted_field_texts

__all__ = ["load_aux_data", "load_template", "weighted_field_texts"]
