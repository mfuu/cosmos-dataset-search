export const en = {
  translation: {
    app: {
      title: 'Dataset Search',
      brand: 'Dataset Search',
    },
    catalog: {
      input: 'Input',
      output: 'Output',
      pipeline: 'Pipeline',
      collections: 'Collections',
      selectPipeline: 'Select pipeline',
      selectCollection: 'Select collection',
      details: 'Details',
    },
    query: {
      type: 'Type of Query',
      typeHint:
        'Choose how you want to search—by entering free text, multi-text, selecting a video from the search results, or using a custom embedding.',
      required: 'Required',
      text: 'Text',
      weighted: 'Multi-text',
      video: 'Video',
      embedding: 'Embedding',
      textHint: 'Enter your query',
      weightedHint:
        'The server will use this information for weighted search. Fill in one or more fields as needed.',
      scene: 'Scene',
      scenePlaceholder: 'e.g. city street, office, classroom, beach, stadium',
      object: 'Object',
      objectPlaceholder: 'e.g. people, vehicles, animals, furniture, tools, food',
      action: 'Action',
      actionPlaceholder: 'e.g. walking, running, driving, cooking, jumping, talking',
      activity: 'Activity / Task',
      activityPlaceholder: 'e.g. playing football, teaching a class, cooking a meal, a car race',
      details: 'Additional details',
      detailsPlaceholder: 'e.g. colors, appearance, positions, interactions, weather, time of day',
      uploadVideo: 'Upload Video',
      uploadEmbedding: 'Upload Embedding',
      noFile: 'No file selected',
      topK: 'Number of results to display',
      topKHint: 'The number of results to be displayed in search results.',
      metadataFilters: 'Metadata Filters',
      metadataHint:
        'Add conditions to narrow down your search results based on specific metadata found in the search results details.',
      metadataPlaceholder:
        'View the available metadata under options "⋮" for each thumbnail to create the appropriate filter.',
      reset: 'Reset',
      run: 'Run',
    },
    results: {
      noData: 'No data available',
      title: 'Search Results',
      clearRatings: 'Clear Ratings',
      downloadQueryEmbedding: 'Download Query Embedding',
      trainProbe: 'Train Linear Probe',
      empty: 'Run a search to see results.',
      score: 'Score',
      resultAlt: 'Search result',
      goodResult: 'Good result',
      badResult: 'Bad result',
      more: 'More',
      metadata: 'Metadata',
      metadataIntro:
        'Use these metadata fields in your “Metadata Filters”, copy the value(s) and ensure you follow the correct syntax. Click the copy icon next to a field to copy just that value, or use “Copy All” for the full set.',
      copyAll: 'Copy All',
      copyValue: 'Copy value',
      copied: 'Copied',
      useWithSearch: 'Use this with search',
    },
    dialogs: {
      close: 'Close',
      collectionDetails: 'Collection Details',
      pipelineDetails: 'Pipeline Details',
      loading: 'Loading…',
      id: 'ID',
      description: 'Description',
      indexType: 'Index Type',
      modelName: 'Model Name',
      embeddingDimension: 'Embedding Dimension',
      similarity: 'Similarity',
      name: 'Name',
      createdAt: 'Created at (UTC)',
      totalDocuments: 'Total Documents',
      createdPipeline: 'Pipeline',
      none: 'None',
      cancel: 'Cancel',
      probeTitle: 'Train Linear Probe - Create and Apply New Embedding',
      probeIntro:
        'You are about to generate a new embedding based on your feedback (upvotes and downvotes) for the current search results.',
      probeApply:
        'This new embedding will be created and automatically applied to the embedding area in your query settings.',
      probeEffect:
        'Applying this embedding will refine future search results to better match your preferences.',
      trainApply: 'Train and Apply Embedding',
    },
    errors: {
      noAsset: 'This result has no media file to search with',
      groundingRequired: 'Set a text, video, or embedding query before training',
      probeFailed: 'Linear probe did not return an embedding',
      noCollection: 'Please select a collection first',
      needText: 'Please enter a query text',
      needWeightedQueries: 'Please fill in at least one query',
      needVideo: 'Please upload a query video',
      needEmbedding: 'Please upload query embedding',
      badEmbedding: 'Invalid embedding format: a line of comma-separated numbers or a JSON array',
      fileReadFailed: 'Failed to read file',
      badJsonObject: '{{name}} must be a JSON object',
      apiUnreachable: 'Cannot reach API ({{url}}): {{message}}',
      apiStatus: 'API {{status}}: {{detail}}',
      videoPreviewFailed: 'Failed to load video for preview',
    },
    language: {
      label: 'Language',
    },
  },
} as const;

type WidenStrings<T> = {
  [K in keyof T]: T[K] extends string ? string : WidenStrings<T[K]>;
};

export type Resources = WidenStrings<typeof en>;
