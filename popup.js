const usageReport = document.getElementById('usageReport');
const limitForm = document.getElementById('limitForm');
const domainInput = document.getElementById('domainInput');
const limitInput = document.getElementById('limitInput');
const clearLimitsBtn = document.getElementById('clearLimitsBtn');

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}m ${secs}s`;
}

// Render the usage data in a table
function renderUsageReport(data) {
  if (!data || Object.keys(data).length === 0) {
    usageReport.innerHTML = '<p>No usage data yet.</p>';
    return;
  }

  let html = '<table><thead><tr><th>Site</th><th>Time Spent</th><th>Limit (min)</th></tr></thead><tbody>';

  for (const [domain, info] of Object.entries(data)) {
    const timeSpent = formatTime(info.timeSpent || 0);
    const limit = info.limit || '—';
    html += `<tr><td>${domain}</td><td>${timeSpent}</td><td>${limit}</td></tr>`;
  }

  html += '</tbody></table>';
  usageReport.innerHTML = html;
}

// Load usage and limits from storage and render report
function loadAndRender() {
  chrome.storage.local.get(['usageData'], (result) => {
    renderUsageReport(result.usageData);
  });
}

// Set time limit handler
limitForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const domain = domainInput.value.trim().toLowerCase();
  const limit = parseInt(limitInput.value, 10);

  if (!domain || isNaN(limit) || limit <= 0) {
    alert('Please enter a valid domain and positive time limit.');
    return;
  }

  chrome.storage.local.get(['usageData'], (result) => {
    let usageData = result.usageData || {};
    if (!usageData[domain]) usageData[domain] = { timeSpent: 0 };

    usageData[domain].limit = limit;

    chrome.storage.local.set({ usageData }, () => {
      loadAndRender();
      domainInput.value = '';
      limitInput.value = '';
    });
  });
});

// Clear all limits handler
clearLimitsBtn.addEventListener('click', () => {
  chrome.storage.local.get(['usageData'], (result) => {
    let usageData = result.usageData || {};
    for (const domain in usageData) {
      if (usageData[domain].limit) {
        delete usageData[domain].limit;
      }
    }
    chrome.storage.local.set({ usageData }, () => {
      loadAndRender();
      alert('All time limits cleared.');
    });
  });
});

// Initial render on popup open
loadAndRender();
