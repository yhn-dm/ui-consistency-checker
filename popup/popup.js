(function () {
  const statusEl = document.getElementById('status');
  const btnScan = document.getElementById('btn-scan');
  const issuesContainer = document.getElementById('issues-container');
  const issuesTitle = document.getElementById('issues-title');
  const issuesList = document.getElementById('issues-list');
  const btnHighlight = document.getElementById('btn-highlight');
  const btnExportJson = document.getElementById('btn-export-json');
  const btnExportCsv = document.getElementById('btn-export-csv');

  let currentTabId = null;
  let currentIssues = [];

  function setStatus(text, isError) {
    statusEl.textContent = text;
    statusEl.className = 'status' + (isError ? ' error' : '');
  }

  function isAllowedUrl(url) {
    if (!url) return false;
    return !url.startsWith('chrome://') && !url.startsWith('edge://') && !url.startsWith('about:');
  }

  function renderIssues(issues) {
    issuesList.innerHTML = '';
    if (!issues || issues.length === 0) {
      issuesTitle.textContent = 'No inconsistency detected';
      btnHighlight.disabled = true;
      btnExportJson.disabled = true;
      btnExportCsv.disabled = true;
      return;
    }
    issuesTitle.textContent = issues.length + ' inconsistency(ies) detected';
    btnHighlight.disabled = false;
    btnExportJson.disabled = false;
    btnExportCsv.disabled = false;
    issues.forEach(function (issue) {
      const li = document.createElement('li');
      const sel = (issue.selector || '').length > 50 ? issue.selector.slice(0, 50) + '…' : (issue.selector || '');
      li.innerHTML = '<span class="selector" title="' + (issue.selector || '') + '">' + escapeHtml(sel) + '</span> ' +
        '<span class="property">' + escapeHtml(issue.property) + '</span> ' +
        '<span class="value">' + escapeHtml(issue.value) + '</span> → expected <span class="group-value">' + escapeHtml(issue.groupValue) + '</span>';
      issuesList.appendChild(li);
    });
  }

  function escapeHtml(s) {
    const div = document.createElement('div');
    div.textContent = s;
    return div.innerHTML;
  }

  function showIssuesPanel() {
    issuesContainer.classList.remove('hidden');
  }

  btnScan.addEventListener('click', function () {
    setStatus('Scanning…');
    showIssuesPanel();
    currentIssues = [];

    chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
      const tab = tabs[0];
      if (!tab || !tab.id) {
        setStatus('Select a tab with a web page.', true);
        renderIssues([]);
        return;
      }
      if (!isAllowedUrl(tab.url)) {
        setStatus('This page cannot be analyzed.', true);
        renderIssues([]);
        return;
      }
      currentTabId = tab.id;

      chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['content/scanner.js', 'content/compare.js', 'content/content.js']
      }).then(function (results) {
        if (chrome.runtime.lastError) {
          setStatus('Unable to analyze this page. Try again or choose another page.', true);
          renderIssues([]);
          return;
        }
        const result = results && results[0] && results[0].result;
        if (result == null) {
          setStatus('Unable to analyze this page. Try again or choose another page.', true);
          renderIssues([]);
          return;
        }
        const issues = Array.isArray(result.issues) ? result.issues : [];
        currentIssues = issues;
        setStatus(issues.length === 0 ? 'No inconsistency detected.' : issues.length + ' inconsistency(ies) found.');
        renderIssues(issues);
      }).catch(function () {
        setStatus('Unable to analyze this page. Try again or choose another page.', true);
        renderIssues([]);
      });
    });
  });

  function doHighlight() {
    if (!currentTabId || currentIssues.length === 0) return;
    chrome.runtime.sendMessage({ type: 'highlight', tabId: currentTabId, issues: currentIssues }, function (response) {
      if (chrome.runtime.lastError || (response && !response.ok)) {
        chrome.scripting.executeScript({
          target: { tabId: currentTabId },
          files: ['content/scanner.js', 'content/compare.js', 'content/content.js']
        }).then(function () {
          chrome.runtime.sendMessage({ type: 'highlight', tabId: currentTabId, issues: currentIssues });
        }).catch(function () {});
      }
    });
  }

  btnHighlight.addEventListener('click', doHighlight);

  function download(filename, mimeType, content) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    chrome.downloads.download({
      url: url,
      filename: filename,
      saveAs: true
    });
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  btnExportJson.addEventListener('click', function () {
    if (currentIssues.length === 0) return;
    download('consistency-report.json', 'application/json', JSON.stringify(currentIssues, null, 2));
  });

  btnExportCsv.addEventListener('click', function () {
    if (currentIssues.length === 0) return;
    const header = 'selector,property,value,groupValue';
    const rows = currentIssues.map(function (i) {
      return '"' + (i.selector || '').replace(/"/g, '""') + '","' + (i.property || '').replace(/"/g, '""') + '","' + (i.value || '').replace(/"/g, '""') + '","' + (i.groupValue || '').replace(/"/g, '""') + '"';
    });
    download('consistency-report.csv', 'text/csv;charset=utf-8', '\uFEFF' + header + '\n' + rows.join('\n'));
  });
})();
