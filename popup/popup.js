const status = document.getElementById("status");
const invertButton = document.getElementById("invert-button");
const panelButton = document.getElementById("panel-button");
const notificationButton = document.getElementById("notification-button");
const downloadButton = document.getElementById("download-button");
const savedTextButton = document.getElementById("saved-text-button");
const guideButton = document.getElementById("guide-button");
const tabCount = document.getElementById("tab-count");

invertButton.addEventListener("click", async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  if (!tab?.id) {
    status.textContent = "No active tab found.";
    return;
  }

  try {
    const response = await chrome.tabs.sendMessage(tab.id, {
      type: "TOGGLE_INVERSION"
    });
    status.textContent = response?.enabled
      ? "Page colors inverted."
      : "Page colors restored.";
  } catch {
    status.textContent = "Open a normal web page and try again.";
  }
});

panelButton.addEventListener("click", async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  if (tab?.windowId) {
    await chrome.sidePanel.open({ windowId: tab.windowId });
  }

  window.close();
});

notificationButton.addEventListener("click", async () => {
  const response = await chrome.runtime.sendMessage({ type: "SHOW_NOTIFICATION" });
  status.textContent = response?.ok
    ? "Notification shown."
    : `Notification failed: ${response?.error || "unknown error"}`;
});

downloadButton.addEventListener("click", async () => {
  await chrome.runtime.sendMessage({ type: "DOWNLOAD_SAMPLE" });
  status.textContent = "Sample download requested.";
});

savedTextButton.addEventListener("click", () => {
  chrome.runtime.openOptionsPage();
});

guideButton.addEventListener("click", async () => {
  await chrome.tabs.create({
    url: chrome.runtime.getURL("guide/guide.html")
  });
  window.close();
});

chrome.tabs.query({}).then((tabs) => {
  tabCount.textContent = `${tabs.length} tabs`;
});

