(function () {
  const DEFAULT_THRESHOLDS = {
    color: 0,
    fontSize: 2,
    padding: 2,
    borderRadius: 2
  };
  const PROP_KEYS = ['color', 'fontSize', 'padding', 'borderRadius'];
  const LENGTH_BASE_PX = 16;
  const MIN_GROUP_SIZE = 3;
  const MAX_FRACTION_FOR_OUTLIER = 0.4;
  
  const COLOR_TOLERANCE = 5;

  function parseRgb(str) {
    if (!str || typeof str !== 'string') return null;
    var m = str.trim().match(/^rgb\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/i) ||
            str.trim().match(/^rgb\s*\(\s*(\d+)\s+(\d+)\s+(\d+)\s*\)$/i);
    if (!m) return null;
    return {
      r: parseInt(m[1], 10),
      g: parseInt(m[2], 10),
      b: parseInt(m[3], 10)
    };
  }

  function colorDistanceRgb(a, b) {
    var oa = typeof a === 'object' && a && 'r' in a ? a : parseRgb(a);
    var ob = typeof b === 'object' && b && 'r' in b ? b : parseRgb(b);
    if (!oa || !ob) return -1;
    var dr = oa.r - ob.r, dg = oa.g - ob.g, db = oa.b - ob.b;
    return Math.sqrt(dr * dr + dg * dg + db * db);
  }

  function normalizeColor(str) {
    if (!str || typeof str !== 'string') return str;
    var s = str.trim();
    var m = s.match(/^rgb\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/i) ||
            s.match(/^rgb\s*\(\s*(\d+)\s+(\d+)\s+(\d+)\s*\)$/i);
    if (m) return 'rgb(' + parseInt(m[1], 10) + ',' + parseInt(m[2], 10) + ',' + parseInt(m[3], 10) + ')';
    m = s.match(/^rgba\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*[\d.]+\s*\)$/i) ||
        s.match(/^rgba\s*\(\s*(\d+)\s+(\d+)\s+(\d+)\s+[\d.]+\s*\)$/i);
    if (m) return 'rgb(' + parseInt(m[1], 10) + ',' + parseInt(m[2], 10) + ',' + parseInt(m[3], 10) + ')';
    m = s.match(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/i);
    if (m) {
      var r = parseInt(m[1] + m[1], 16), g = parseInt(m[2] + m[2], 16), b = parseInt(m[3] + m[3], 16);
      return 'rgb(' + r + ',' + g + ',' + b + ')';
    }
    m = s.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
    if (m) return 'rgb(' + parseInt(m[1], 16) + ',' + parseInt(m[2], 16) + ',' + parseInt(m[3], 16) + ')';
    return s;
  }

  function normalizeLength(str, basePx) {
    if (str == null || typeof str !== 'string') return NaN;
    basePx = basePx || LENGTH_BASE_PX;
    var s = str.trim();
    var m = s.match(/^(-?[\d.]+)px$/i);
    if (m) return parseFloat(m[1]);
    m = s.match(/^(-?[\d.]+)em$/i);
    if (m) return parseFloat(m[1]) * basePx;
    m = s.match(/^(-?[\d.]+)rem$/i);
    if (m) return parseFloat(m[1]) * basePx;
    return NaN;
  }

  function mode(arr) {
    var counts = {};
    var max = 0;
    var modeVal = null;
    for (var i = 0; i < arr.length; i++) {
      var v = arr[i];
      counts[v] = (counts[v] || 0) + 1;
      if (counts[v] > max) {
        max = counts[v];
        modeVal = v;
      }
    }
    return modeVal;
  }

  function parsePx(str) {
    if (typeof str !== 'string') return NaN;
    var m = str.trim().match(/^(-?[\d.]+)px$/);
    return m ? parseFloat(m[1]) : NaN;
  }

  function isOutlier(value, groupValue, prop, thresholds, normalizedValue, normalizedGroupValue) {
    var t = (thresholds && thresholds[prop]) != null ? thresholds[prop] : DEFAULT_THRESHOLDS[prop];
    if (prop === 'color') {
      var dist = colorDistanceRgb(normalizedValue, normalizedGroupValue);
      if (dist >= 0 && dist <= COLOR_TOLERANCE) return false;
      if (dist >= 0) return true;
      return normalizedValue !== normalizedGroupValue;
    }
    var v = typeof normalizedValue === 'number' && !isNaN(normalizedValue) ? normalizedValue : parsePx(value);
    var g = typeof normalizedGroupValue === 'number' && !isNaN(normalizedGroupValue) ? normalizedGroupValue : parsePx(groupValue);
    if (isNaN(v) || isNaN(g)) return value !== groupValue;
    return Math.abs(v - g) > t;
  }

  function runCompare(scannerResult, thresholds) {
    var issues = [];
    var th = thresholds || DEFAULT_THRESHOLDS;

    (scannerResult.groups || []).forEach(function (group) {
      var elements = group.elements;
      if (elements.length < MIN_GROUP_SIZE) return;

      var groupSize = elements.length;

      PROP_KEYS.forEach(function (prop) {
        var rawValues = elements.map(function (e) { return e.styles[prop]; }).filter(Boolean);
        if (rawValues.length === 0) return;

        var normalizedValues;
        var groupValueNorm;
        var displayGroupValue;

        var idxFirst;
        if (prop === 'color') {
          normalizedValues = rawValues.map(function (v) { return normalizeColor(v); });
          groupValueNorm = mode(normalizedValues);
          idxFirst = normalizedValues.indexOf(groupValueNorm);
          displayGroupValue = idxFirst >= 0 ? rawValues[idxFirst] : (groupValueNorm || '');
        } else {
          normalizedValues = rawValues.map(function (v) { return normalizeLength(v, LENGTH_BASE_PX); });
          var valid = normalizedValues.filter(function (n) { return !isNaN(n); });
          if (valid.length === 0) return;
          groupValueNorm = mode(valid);
          idxFirst = normalizedValues.indexOf(groupValueNorm);
          displayGroupValue = idxFirst >= 0 ? rawValues[idxFirst] : (groupValueNorm + 'px');
        }

        var countByNorm = {};
        normalizedValues.forEach(function (n) {
          var key = (typeof n === 'number' && !isNaN(n)) ? n : n;
          countByNorm[key] = (countByNorm[key] || 0) + 1;
        });

        elements.forEach(function (el) {
          var value = el.styles[prop];
          if (value == null) return;
          var norm = prop === 'color' ? normalizeColor(value) : normalizeLength(value, LENGTH_BASE_PX);
          var countForValue = countByNorm[norm];
          if (countForValue == null) countForValue = 0;
          if (countForValue / groupSize >= MAX_FRACTION_FOR_OUTLIER) return;
          if (isOutlier(value, displayGroupValue, prop, th, norm, groupValueNorm)) {
            issues.push({
              selector: el.selector,
              property: prop,
              value: value,
              groupValue: displayGroupValue
            });
          }
        });
      });
    });

    return { issues: issues };
  }

  window.__consistencyCompare = { runCompare };
})();
