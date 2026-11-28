const DATA_URL = chrome.runtime.getURL("data/company-problems.json");
const searchInput = document.getElementById("search");
const resultsElement = document.getElementById("results");
const statusElement = document.getElementById("status");
const problemCountElement = document.getElementById("problem-count");
let problems = [];

function renderResults(query) {
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const matches = problems.filter((problem) => {
    return problem.title.toLocaleLowerCase().includes(normalizedQuery) ||
      problem.companies.some((company) => company.name.toLocaleLowerCase().includes(normalizedQuery));
  }).slice(0, 20);

  resultsElement.replaceChildren();
  if (matches.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-results";
    empty.textContent = "No matching problems found.";
    resultsElement.appendChild(empty);
    return;
  }

  for (const problem of matches) {
    const link = document.createElement("a");
    link.className = "result";
    link.href = problem.link;
    link.target = "_blank";
    link.rel = "noreferrer";

    const title = document.createElement("span");
    title.className = "result-title";
    title.appendChild(document.createTextNode(problem.title));

    const difficulty = document.createElement("span");
    difficulty.className = `difficulty ${problem.difficulty}`;
    difficulty.textContent = problem.difficulty;
    title.appendChild(difficulty);

    const companies = document.createElement("span");
    companies.className = "result-companies";
    companies.textContent = problem.companies.slice(0, 5).map((company) => company.name).join(", ") +
      (problem.companies.length > 5 ? ` +${problem.companies.length - 5}` : "");

    link.append(title, companies);
    resultsElement.appendChild(link);
  }
}

searchInput.addEventListener("input", () => renderResults(searchInput.value));

fetch(DATA_URL)
  .then((response) => {
    if (!response.ok) {
      throw new Error(`Company data request failed: ${response.status}`);
    }
    return response.json();
  })
  .then((data) => {
    problems = Object.values(data);
    problemCountElement.textContent = `${problems.length.toLocaleString()} problems`;
    statusElement.textContent = "Search problems or company names.";
    renderResults("");
  })
  .catch((error) => {
    statusElement.textContent = "Company data could not be loaded.";
    console.error("LeetCode Company Insights: unable to load company data.", error);
  });
