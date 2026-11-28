const updateDataButton = document.getElementById("update-data-button");
const updateStatus = document.getElementById("update-status");
const dataSummary = document.getElementById("data-summary");
const themeStatus = document.getElementById("theme-status");
const themeInputs = [...document.querySelectorAll('input[name="theme"]')];
let currentTheme = "light";

function formatUpdatedAt(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "an unknown time" : date.toLocaleString();
}

function renderDataSummary(updatedAt, stats, problemCount) {
  if (updatedAt && stats) {
    dataSummary.textContent =
      `Last updated ${formatUpdatedAt(updatedAt)} · ${stats.problemCount.toLocaleString()} problems from ${stats.companyCount.toLocaleString()} companies.`;
    return;
  }
  dataSummary.textContent = `Using the bundled dataset · ${problemCount.toLocaleString()} problems.`;
}

async function loadSettings() {
  const [settings, problems] = await Promise.all([
    chrome.storage.local.get(["theme", "companyDataUpdatedAt", "companyDataStats"]),
    CompanyProblemSearch.load()
  ]);
  currentTheme = settings.theme === "dark" ? "dark" : "light";
  themeInputs.forEach((input) => {
    input.checked = input.value === currentTheme;
  });
  renderDataSummary(settings.companyDataUpdatedAt, settings.companyDataStats, problems.length);
}

themeInputs.forEach((input) => {
  input.addEventListener("change", async () => {
    if (!input.checked) {
      return;
    }

    const previousTheme = currentTheme;
    try {
      await chrome.storage.local.set({ theme: input.value });
      currentTheme = input.value;
      themeStatus.textContent = "Theme saved.";
    } catch (error) {
      themeInputs.forEach((themeInput) => {
        themeInput.checked = themeInput.value === previousTheme;
      });
      themeStatus.textContent = `Could not save the theme: ${String(error)}`;
      console.error("LeetCode Company Insights: unable to save theme preference.", error);
    }
  });
});

updateDataButton.addEventListener("click", async () => {
  updateDataButton.disabled = true;
  updateDataButton.textContent = "Updating…";
  updateStatus.textContent = "Finding company data files on GitHub…";
  try {
    const hasGitHubAccess = await chrome.permissions.request({
      origins: [
        "https://api.github.com/*",
        "https://raw.githubusercontent.com/*"
      ]
    });
    if (!hasGitHubAccess) {
      throw new Error("GitHub access was not granted.");
    }

    const { data, companyCount } = await CompanyDataUpdater.fetchLatestCompanyData({
      onProgress(progress) {
        if (progress.phase === "fetching") {
          updateStatus.textContent =
            `Downloading company data: ${progress.completed.toLocaleString()} of ${progress.total.toLocaleString()} files…`;
        }
      }
    });
    const problemCount = Object.keys(data).length;
    const updatedAt = new Date().toISOString();
    const stats = { problemCount, companyCount };
    await chrome.storage.local.set({
      companyProblems: data,
      companyDataUpdatedAt: updatedAt,
      companyDataStats: stats
    });
    renderDataSummary(updatedAt, stats, problemCount);
    updateStatus.textContent = `Updated ${problemCount.toLocaleString()} problems from ${companyCount.toLocaleString()} companies.`;
  } catch (error) {
    updateStatus.textContent = `Update failed; your existing dataset was kept. ${String(error)}`;
    console.error("LeetCode Company Insights: unable to update company data.", error);
  } finally {
    updateDataButton.disabled = false;
    updateDataButton.textContent = "Update data";
  }
});

loadSettings().catch((error) => {
  dataSummary.textContent = "Could not read the current settings or dataset.";
  console.error("LeetCode Company Insights: unable to load settings.", error);
});
