(function () {
  const MAX_PER_GROUP = 50;
  const MAX_NODES = 500;
  const IDLE_TIMEOUT_MS = 100;
  const MIN_WIDTH_PX = 10;
  const MIN_HEIGHT_PX = 10;
  const GROUP_SELECTORS = [
    'button',
    'input[type="text"]',
    'input[type="submit"]',
    'input[type="button"]',
    'input[type="email"]',
    'input[type="password"]',
    'input'
  ];
  const STYLE_PROPS = ['color', 'fontSize', 'paddingTop', 'borderRadius'];

  function isVisible(el) {
    try {
      var s = window.getComputedStyle(el);
      if (s.display === 'none') return false;
      if (s.visibility === 'hidden') return false;
      var op = parseFloat(s.opacity, 10);
      if (isNaN(op) || op < 0.01) return false;
      var rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return false;
      if (MIN_WIDTH_PX > 0 && rect.width < MIN_WIDTH_PX) return false;
      if (MIN_HEIGHT_PX > 0 && rect.height < MIN_HEIGHT_PX) return false;
    } catch (_) {
      return false;
    }
    return true;
  }

  function getElementContext(el) {
    var tag = el.tagName ? el.tagName.toLowerCase() : 'unknown';
    if (!el.classList || el.classList.length === 0) return tag;
    var firstClass = el.classList[0];
    return firstClass ? tag + '.' + firstClass : tag;
  }

  function getUniqueSelector(el) {
    if (el.id && /^[a-zA-Z][\w-]*$/.test(el.id)) return '#' + el.id;
    const path = [];
    let current = el;
    while (current && current !== document.body) {
      const tag = current.tagName.toLowerCase();
      const parent = current.parentElement;
      if (!parent) break;
      const idx = Array.from(parent.children).indexOf(current) + 1;
      path.unshift(tag + ':nth-child(' + idx + ')');
      current = parent;
    }
    return path.length ? 'body > ' + path.join(' > ') : el.tagName.toLowerCase();
  }

  function getStyles(el) {
    const s = window.getComputedStyle(el);
    return {
      color: s.color,
      fontSize: s.fontSize,
      padding: s.paddingTop,
      borderRadius: s.borderRadius
    };
  }

  function scanDocument() {
    return new Promise(function (resolve) {
      const groups = [];
      let totalNodes = 0;
      let groupIndex = 0;

      function processNextGroup() {
        if (groupIndex >= GROUP_SELECTORS.length) {
          resolve({ groups: groups });
          return;
        }
        var selector = GROUP_SELECTORS[groupIndex];
        var elements = [];
        try {
          elements = Array.from(document.querySelectorAll(selector));
        } catch (_) {}

        var byContext = {};
        elements.forEach(function (el) {
          if (!isVisible(el)) return;
          var ctx = getElementContext(el);
          if (!byContext[ctx]) byContext[ctx] = [];
          byContext[ctx].push(el);
        });

        var contexts = Object.keys(byContext);
        for (var c = 0; c < contexts.length && totalNodes < MAX_NODES; c++) {
          var context = contexts[c];
          var list = byContext[context];
          var cap = Math.min(MAX_PER_GROUP, MAX_NODES - totalNodes);
          var slice = list.slice(0, cap);
          totalNodes += slice.length;
          var items = slice.map(function (el) {
            return {
              selector: getUniqueSelector(el),
              styles: getStyles(el)
            };
          });
          groups.push({ type: selector, context: context, elements: items });
        }

        groupIndex++;
        if (groupIndex >= GROUP_SELECTORS.length || totalNodes >= MAX_NODES) {
          resolve({ groups: groups });
          return;
        }
        if (typeof requestIdleCallback !== 'undefined') {
          requestIdleCallback(processNextGroup, { timeout: IDLE_TIMEOUT_MS });
        } else {
          setTimeout(processNextGroup, IDLE_TIMEOUT_MS);
        }
      }

      processNextGroup();
    });
  }

  window.__consistencyScanner = { scanDocument };
})();
