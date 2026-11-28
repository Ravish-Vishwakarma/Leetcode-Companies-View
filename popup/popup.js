const DATA_URL = chrome.runtime.getURL("data/company-problems.json");
const searchInput = document.getElementById("search");
const resultsElement = document.getElementById("results");
const statusElement = document.getElementById("status");
const problemCountElement = document.getElementById("problem-count");
const showAllButton = document.getElementById("show-all-button");
const PREVIEW_LIMIT = 5;
let problems = [];

function renderResults(query) {
  const matches = CompanyProblemSearch.filter(problems, query);
  const visibleMatches = matches.slice(0, PREVIEW_LIMIT);

  resultsElement.replaceChildren();
  showAllButton.hidden = matches.length <= PREVIEW_LIMIT;
  showAllButton.textContent = `Show all ${matches.length.toLocaleString()} in side panel`;

  if (matches.length === 0) {
    statusElement.textContent = "No matching problems found.";
    const empty = document.createElement("div");
    empty.className = "empty-results";
    empty.textContent = "Try another problem title or company.";
    resultsElement.appendChild(empty);
    return;
  }

  statusElement.textContent = matches.length > PREVIEW_LIMIT
    ? `Showing ${PREVIEW_LIMIT} of ${matches.length.toLocaleString()} matching problems.`
    : `${matches.length} matching ${matches.length === 1 ? "problem" : "problems"}.`;
  for (const problem of visibleMatches) {
    resultsElement.appendChild(CompanyProblemSearch.createResult(problem));
  }
}

searchInput.addEventListener("input", () => renderResults(searchInput.value));

showAllButton.addEventListener("click", async () => {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) {
      throw new Error("No active browser tab was found.");
    }
    const query = encodeURIComponent(searchInput.value);
    await chrome.sidePanel.setOptions({
      tabId: tab.id,
      path: `sidepanel/sidepanel.html?q=${query}`
    });
    await chrome.sidePanel.open({ tabId: tab.id });
    window.close();
  } catch (error) {
    statusElement.textContent = `Could not open the side panel: ${String(error)}`;
    console.error("LeetCode Company Insights: unable to open the side panel.", error);
  }
});

CompanyProblemSearch.load()
  .then((data) => {
    problems = data;
    problemCountElement.textContent = `${problems.length.toLocaleString()} problems`;
    renderResults("");
  })
  .catch((error) => {
    statusElement.textContent = "Company data could not be loaded.";
    console.error("LeetCode Company Insights: unable to load company data.", error);
  });
