"""Annotation utilities: template-driven loading and embedding-text flattening."""

from .flatten import embedding_text
from .loading import load_annotation
from .template import load_template

__all__ = ["embedding_text", "load_annotation", "load_template"]
