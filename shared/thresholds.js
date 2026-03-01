const SCAN_PROPERTIES = ['color', 'fontSize', 'padding', 'borderRadius'];

const DEFAULT_THRESHOLDS = {
  color: 0,
  fontSize: 2,
  padding: 2,
  borderRadius: 2
};

const DEFAULT_PREFS = {
  thresholds: { ...DEFAULT_THRESHOLDS },
  properties: [...SCAN_PROPERTIES]
};
