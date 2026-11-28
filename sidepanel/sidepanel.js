const titleElement = document.getElementById("tab-title");
const urlElement = document.getElementById("tab-url");
const refreshButton = document.getElementById("refresh");

async function refreshTabDetails() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  titleElement.textContent = tab?.title || "Unavailable";
  urlElement.textContent = tab?.url || "Unavailable";
}

refreshButton.addEventListener("click", refreshTabDetails);
refreshTabDetails();
