const enabledInput = document.getElementById("enabled");
const colorInput = document.getElementById("highlight-color");
const badgeTextInput = document.getElementById("badge-text");
const badgeColorInput = document.getElementById("badge-color");
const status = document.getElementById("status");
const savedNoteInput = document.getElementById("saved-note");
const noteStatus = document.getElementById("note-status");

async function restoreOptions() {
  const settings = await chrome.storage.sync.get({
    enabled: true,
    highlightColor: "#fff3cd",
    badgeText: "HI",
    badgeColor: "#1a73e8"
  });

  enabledInput.checked = settings.enabled;
  colorInput.value = settings.highlightColor;
  badgeTextInput.value = settings.badgeText;
  badgeColorInput.value = settings.badgeColor;

  const { savedNote = "" } = await chrome.storage.local.get("savedNote");
  savedNoteInput.value = savedNote;
}

async function saveOptions() {
  const settings = {
    enabled: enabledInput.checked,
    highlightColor: colorInput.value,
    badgeText: badgeTextInput.value.trim(),
    badgeColor: badgeColorInput.value
  };
  await chrome.storage.sync.set(settings);

  status.textContent = "Settings saved.";
  window.setTimeout(() => {
    status.textContent = "";
  }, 1500);
}

async function updateBadge(text) {
  const response = await chrome.runtime.sendMessage({
    type: "SET_BADGE",
    text,
    color: badgeColorInput.value
  });

  status.textContent = response?.ok
    ? text ? `Badge shown as "${text}".` : "Badge hidden."
    : `Badge update failed: ${response?.error || "unknown error"}`;
  window.setTimeout(() => {
    status.textContent = "";
  }, 1500);
}

async function saveNote() {
  try {
    await chrome.storage.local.set({ savedNote: savedNoteInput.value });
    noteStatus.textContent = "Text saved in this browser.";
  } catch (error) {
    noteStatus.textContent = `Could not save text: ${error.message || String(error)}`;
  }
}

async function clearNote() {
  try {
    await chrome.storage.local.remove("savedNote");
    savedNoteInput.value = "";
    noteStatus.textContent = "Saved text cleared.";
  } catch (error) {
    noteStatus.textContent = `Could not clear text: ${error.message || String(error)}`;
  }
}

enabledInput.addEventListener("change", saveOptions);
colorInput.addEventListener("change", saveOptions);
badgeTextInput.addEventListener("change", saveOptions);
badgeColorInput.addEventListener("change", saveOptions);
document.getElementById("save-note").addEventListener("click", saveNote);
document.getElementById("clear-note").addEventListener("click", clearNote);
document.getElementById("show-badge").addEventListener("click", () => {
  updateBadge(badgeTextInput.value.trim());
});
document.getElementById("hide-badge").addEventListener("click", () => {
  updateBadge("");
});

restoreOptions();
