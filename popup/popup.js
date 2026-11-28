const problemCountElement = document.getElementById("problem-count");
const statusElement = document.getElementById("status");
const showCompaniesButton = document.getElementById("show-companies-button");
const openExplorerButton = document.getElementById("open-explorer-button");
const openSettingsButton = document.getElementById("open-settings-button");
let activeProblem;

function getLeetCodeProblemSlug(tabUrl) {
  try {
    const url = new URL(tabUrl);
    if (url.protocol !== "https:" || !["leetcode.com", "leetcode.cn"].includes(url.hostname)) {
      return undefined;
    }
    return url.pathname.match(/^\/problems\/([a-z0-9-]+)(?:\/|$)/i)?.[1].toLowerCase();
  } catch {
    return undefined;
  }
}

async function configureCompanyButton(problems) {
  try {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    if (typeof tab?.id !== "number" || typeof tab.url !== "string") {
      return;
    }

    const slug = getLeetCodeProblemSlug(tab.url);
    const problem = slug ? problems.find((item) => item.slug === slug) : undefined;
    if (!problem?.companies.length) {
      return;
    }

    const response = await chrome.runtime.sendMessage({
      type: "CONFIGURE_COMPANY_PANEL",
      slug,
      tabId: tab.id
    });
    if (!response?.ok) {
      throw new Error(response?.error || "No response from the extension service worker.");
    }

    activeProblem = { slug, tabId: tab.id };
    showCompaniesButton.hidden = false;
    statusElement.textContent = `${problem.companies.length} companies available for this problem.`;
  } catch (error) {
    statusElement.textContent = `Could not prepare company details: ${String(error)}`;
    console.error("LeetCode Company Insights: unable to prepare company details from the popup.", error);
  }
}

showCompaniesButton.addEventListener("click", async () => {
  if (!activeProblem) {
    return;
  }

  try {
    const response = await chrome.runtime.sendMessage({
      type: "OPEN_COMPANY_PANEL",
      ...activeProblem
    });
    if (!response?.ok) {
      throw new Error(response?.error || "No response from the extension service worker.");
    }
    window.close();
  } catch (error) {
    statusElement.textContent = `Could not open company details: ${String(error)}`;
    console.error("LeetCode Company Insights: unable to open company details from the popup.", error);
  }
});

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

openSettingsButton.addEventListener("click", async () => {
  try {
    await chrome.runtime.openOptionsPage();
    window.close();
  } catch (error) {
    statusElement.textContent = `Could not open settings: ${String(error)}`;
    console.error("LeetCode Company Insights: unable to open settings.", error);
  }
});

CompanyProblemSearch.load()
  .then((problems) => {
    problemCountElement.textContent = `${problems.length.toLocaleString()} problems`;
    statusElement.textContent = "Browse the full list by company, difficulty, or topic.";
    return configureCompanyButton(problems);
  })
  .catch((error) => {
    problemCountElement.textContent = "Unavailable";
    statusElement.textContent = "Company data could not be loaded.";
    console.error("LeetCode Company Insights: unable to load company data.", error);
  });
