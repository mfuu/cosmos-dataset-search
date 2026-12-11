"""Constants shared between the API server and the ingest clients."""

# Maximum number of metadata entries allowed on a document.
MAX_METADATA_KEYS = 42
# Maximum length of a string metadata value.
MAX_METADATA_VALUE_LENGTH = 1024

# Annotation sidecar documents share the video collection with the videos they
# describe. Documents uploaded with ``doc_kind="annotation"`` are stamped
# server-side (see ``_convert_to_haystack_document``): the service derives
# their document id from the video document id and writes the ``doc_kind``
# marker into their metadata.
DOC_KIND_ANNOTATION = "annotation"
DOC_KIND_VIDEO = "video"
