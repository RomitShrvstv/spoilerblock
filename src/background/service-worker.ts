chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.sync.get(
    ["spoilerblock_phrases", "spoilerblock_enabled", "spoilerblock_permissions_granted", "spoilerblock_version"],
    (result) => {
      if (result.spoilerblock_version === undefined) {
        chrome.storage.sync.set({
          spoilerblock_phrases: [],
          spoilerblock_enabled: true,
          spoilerblock_permissions_granted: false,
          spoilerblock_version: 1,
        });
      }
    }
  );
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === "REQUEST_HOST_PERMISSIONS") {
    chrome.permissions.request(
      {
        origins: [
          "*://*.twitter.com/*",
          "*://*.x.com/*",
          "*://*.reddit.com/*",
          "*://*.instagram.com/*",
        ],
      },
      (granted) => {
        if (granted) {
          chrome.storage.sync.set({ spoilerblock_permissions_granted: true });
        }
        sendResponse({ granted });
      }
    );
    return true;
  }
});