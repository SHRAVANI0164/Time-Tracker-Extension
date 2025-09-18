// Tracks active tab time and alerts if limit exceeded
let activeTabId = null;
let activeDomain = null;
let startTime = null;

function getDomain(url) {
  try {
    const u = new URL(url);
    return u.hostname.replace('www.', '');
  } catch {
    return null;
  }
}

function updateUsage(domain, seconds) {
  if (!domain) return;
  chrome.storage.local.get(['usageData'], (result) => {
    let usageData = result.usageData || {};
    if (!usageData[domain]) {
      usageData[domain] = { timeSpent: 0 };
    }
    usageData[domain].timeSpent += seconds;

    // Check limit
    if (
      usageData[domain].limit &&
      usageData[domain].timeSpent >= usageData[domain].limit * 60
    ) {
      chrome.notifications.create(domain, {
        type: 'basic',
        iconUrl: 'icon.png',
        title: '⏳ Time Limit Reached',
        message: `You have reached your time limit on ${domain}.`,
        buttons: [
          { title: '➕ Add 5 min' },
          { title: '❌ Close Tab' },
        ],
        priority: 2,
      });
    }

    chrome.storage.local.set({ usageData });
  });
}

function startTracking(tabId, domain) {
  activeTabId = tabId;
  activeDomain = domain;
  startTime = Date.now();
}

function stopTracking() {
  if (!activeDomain || !startTime) return;
  const seconds = Math.floor((Date.now() - startTime) / 1000);
  updateUsage(activeDomain, seconds);
  activeTabId = null;
  activeDomain = null;
  startTime = null;
}

function checkActiveTab() {
  chrome.tabs.query({ active: true, lastFocusedWindow: true }, (tabs) => {
    if (!tabs || tabs.length === 0) {
      stopTracking();
      return;
    }
    const tab = tabs[0];
    const domain = getDomain(tab.url);

    if (tab.id !== activeTabId) {
      // Tab changed
      stopTracking();
      if (domain) startTracking(tab.id, domain);
    }
  });
}

// Track time every 5 seconds
setInterval(() => {
  if (!activeDomain || !startTime) return;
  const seconds = Math.floor((Date.now() - startTime) / 1000);
  if (seconds >= 5) {
    updateUsage(activeDomain, seconds);
    startTime = Date.now();
  }
}, 5000);

// Listen for tab changes to update active tab
chrome.tabs.onActivated.addListener(() => {
  checkActiveTab();
});

chrome.tabs.onUpdated.addListener(() => {
  checkActiveTab();
});

chrome.windows.onFocusChanged.addListener(() => {
  checkActiveTab();
});

// Handle notification button clicks
chrome.notifications.onButtonClicked.addListener((notifId, btnIndex) => {
  const domain = notifId; // we used domain as notifId
  chrome.storage.local.get(['usageData'], (result) => {
    let usageData = result.usageData || {};
    if (!usageData[domain]) return;

    if (btnIndex === 0) {
      // ➕ Add 5 min
      usageData[domain].limit += 5;
      chrome.storage.local.set({ usageData });
      chrome.notifications.clear(notifId);
    } else if (btnIndex === 1) {
      // ❌ Close tab
      chrome.tabs.query({ active: true, lastFocusedWindow: true }, (tabs) => {
        const tab = tabs[0];
        if (tab && getDomain(tab.url) === domain) {
          chrome.tabs.remove(tab.id);
        }
      });
      chrome.notifications.clear(notifId);
    }
  });
});

// Initialize tracking
checkActiveTab();
