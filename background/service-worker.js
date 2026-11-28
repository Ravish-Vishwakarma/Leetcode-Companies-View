const CONTEXT_MENU_ID = "boilerplate-selection";
const ALARM_NAME = "boilerplate-heartbeat";

chrome.runtime.onInstalled.addListener(async (details) => {
  const defaultSettings = {
    enabled: true,
    highlightColor: "#fff3cd",
    pageTitle: "",
    badgeText: "HI",
    badgeColor: "#1a73e8"
  };
  const savedSettings = await chrome.storage.sync.get(defaultSettings);
  const missingSettings = Object.fromEntries(
    Object.entries(defaultSettings).filter(([key]) => savedSettings[key] === undefined)
  );

  if (Object.keys(missingSettings).length > 0) {
    await chrome.storage.sync.set(missingSettings);
  }

  await chrome.action.setBadgeText({ text: savedSettings.badgeText });
  await chrome.action.setBadgeBackgroundColor({ color: savedSettings.badgeColor });

  if (details.reason === "install") {
    chrome.runtime.openOptionsPage();
  }

  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: CONTEXT_MENU_ID,
      title: "Highlight selected text",
      contexts: ["selection"]
    });

    chrome.contextMenus.create({
      id: "open-side-panel",
      title: "Open extension side panel",
      contexts: ["page", "selection"]
    });
  });

  await chrome.alarms.create(ALARM_NAME, {
    periodInMinutes: 30
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === CONTEXT_MENU_ID && tab?.id) {
    await chrome.tabs.sendMessage(tab.id, {
      type: "HIGHLIGHT_SELECTION",
      text: info.selectionText
    });
  }

  if (info.menuItemId === "open-side-panel" && tab?.windowId) {
    await chrome.sidePanel.open({ windowId: tab.windowId });
  }
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM_NAME) {
    console.log("Boilerplate heartbeat:", new Date().toISOString());
  }
});

chrome.commands.onCommand.addListener(async (command, tab) => {
  if (command === "toggle-inversion" && tab?.id) {
    await chrome.tabs.sendMessage(tab.id, { type: "TOGGLE_INVERSION" });
  }
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === "GET_SETTINGS") {
    chrome.storage.sync.get(["enabled", "highlightColor", "badgeText", "badgeColor"]).then(sendResponse);
    return true;
  }

  if (message.type === "SET_BADGE") {
    const text = String(message.text ?? "");
    const color = String(message.color ?? "");

    if (text.length > 4) {
      sendResponse({ ok: false, error: "Badge text must be 4 characters or fewer." });
      return;
    }

    if (!/^#[0-9a-f]{6}$/i.test(color)) {
      sendResponse({ ok: false, error: "Choose a valid six-digit badge color." });
      return;
    }

    Promise.all([
      chrome.action.setBadgeText({ text }),
      chrome.action.setBadgeBackgroundColor({ color })
    ]).then(() => {
      sendResponse({ ok: true });
    }).catch((error) => {
      sendResponse({ ok: false, error: error.message || String(error) });
    });
    return true;
  }

  if (message.type === "SHOW_NOTIFICATION") {
    chrome.notifications.create({
      type: "basic",
      iconUrl: chrome.runtime.getURL("icons/128.png"),
      title: "Chrome Extension Boilerplate",
      message: "This notification was created by the background service worker."
    }, (notificationId) => {
      const error = chrome.runtime.lastError;
      sendResponse({
        ok: !error && Boolean(notificationId),
        error: error?.message
      });
    });
    return true;
  }

  if (message.type === "DOWNLOAD_SAMPLE") {
    const content = "Chrome Extension Boilerplate sample download";
    const url = `data:text/plain;charset=utf-8,${encodeURIComponent(content)}`;
    chrome.downloads.download({
      url,
      filename: "extension-boilerplate.txt",
      saveAs: true
    });
  }
});

chrome.omnibox.onInputEntered.addListener(async (text) => {
  const query = encodeURIComponent(text.trim() || "Chrome Extension Boilerplate");
  await chrome.tabs.create({ url: `https://www.google.com/search?q=${query}` });
});

chrome.omnibox.onInputChanged.addListener((text, suggest) => {
  suggest([
    {
      content: text,
      description: `Search Google for: ${text || "Chrome Extension Boilerplate"}`
    }
  ]);
});
