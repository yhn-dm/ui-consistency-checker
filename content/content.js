(function () {
  function injectOverlayCss() {
    if (document.getElementById('consistency-overlay-css')) return;
    const link = document.createElement('link');
    link.id = 'consistency-overlay-css';
    link.rel = 'stylesheet';
    link.href = chrome.runtime.getURL('content/overlay.css');
    (document.head || document.documentElement).appendChild(link);
  }

  function applyHighlight(issues) {
    injectOverlayCss();
    (issues || []).forEach(function (issue) {
      try {
        const el = document.querySelector(issue.selector);
        if (el) el.classList.add('consistency-issue');
      } catch (_) {}
    });
  }

  chrome.runtime.onMessage.addListener(function (msg, _sender, sendResponse) {
    if (msg.type === 'highlight' && msg.issues) {
      applyHighlight(msg.issues);
      sendResponse({ ok: true });
    }
    return false;
  });

  if (window.__consistencyCheckerInjected) {
    return;
  }
  window.__consistencyCheckerInjected = true;

  if (typeof window.__consistencyScanner === 'undefined' || typeof window.__consistencyCompare === 'undefined') {
    return Promise.resolve({ issues: [] });
  }

  return window.__consistencyScanner.scanDocument().then(function (result) {
    const out = window.__consistencyCompare.runCompare(result);
    return { issues: out.issues };
  });
})();
