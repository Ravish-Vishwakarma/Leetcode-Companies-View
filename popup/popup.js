const problemCountElement = document.getElementById("problem-count");
const statusElement = document.getElementById("status");
const openExplorerButton = document.getElementById("open-explorer-button");

openExplorerButton.addEventListener("click", async () => {
  try {
    const response = await chrome.runtime.sendMessage({
      type: "OPEN_PROBLEM_EXPLORER",
      query: ""
    });
    if (!response?.ok) {
      throw new Error(response?.error || "No response from the extension service worker.");
    }
    window.close();
  } catch (error) {
    statusElement.textContent = `Could not open the problem explorer: ${String(error)}`;
    console.error("LeetCode Company Insights: unable to open the problem explorer.", error);
  }
});

CompanyProblemSearch.load()
  .then((problems) => {
    problemCountElement.textContent = `${problems.length.toLocaleString()} problems`;
    statusElement.textContent = "Browse the full list by company, difficulty, or topic.";
  })
  .catch((error) => {
    problemCountElement.textContent = "Unavailable";
    statusElement.textContent = "Company data could not be loaded.";
    console.error("LeetCode Company Insights: unable to load company data.", error);
  });
