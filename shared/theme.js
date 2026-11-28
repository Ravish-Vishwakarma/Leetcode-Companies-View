(function initializeTheme() {
  const applyTheme = (theme) => {
    document.documentElement.dataset.lciTheme = theme === "dark" ? "dark" : "light";
  };

  chrome.storage.local.get("theme", (settings) => {
    if (chrome.runtime.lastError) {
      console.error("LeetCode Company Insights: unable to load theme preference.", chrome.runtime.lastError.message);
    }
    applyTheme(settings?.theme);
  });
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === "local" && changes.theme) {
      applyTheme(changes.theme.newValue);
    }
  });
})();
