let extensionEnabled = false;

async function loadSettings() {
  const settings = await chrome.storage.sync.get(["enabled", "highlightColor"]);
  extensionEnabled = settings.enabled !== false;

  if (!extensionEnabled) {
    document.documentElement.classList.remove("chrome-extension-inverted");
  }

  if (settings.highlightColor) {
    document.documentElement.style.setProperty(
      "--extension-highlight-color",
      settings.highlightColor
    );
  }
}

function toggleInversion() {
  if (!extensionEnabled) {
    document.documentElement.classList.remove("chrome-extension-inverted");
    return false;
  }

  document.documentElement.classList.toggle("chrome-extension-inverted");
  return document.documentElement.classList.contains("chrome-extension-inverted");
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "TOGGLE_INVERSION") {
    const enabled = toggleInversion();
    sendResponse({ enabled });
  }

  if (message.type === "HIGHLIGHT_SELECTION") {
    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0) {
      const mark = document.createElement("mark");
      mark.className = "chrome-extension-mark";
      selection.getRangeAt(0).surroundContents(mark);
    }
  }

  return true;
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === "sync") {
    loadSettings();
  }
});

loadSettings();
