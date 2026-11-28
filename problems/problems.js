const searchInput = document.getElementById("search");
const companyFilter = document.getElementById("company-filter");
const difficultyFilter = document.getElementById("difficulty-filter");
const topicFilter = document.getElementById("topic-filter");
const resultsCount = document.getElementById("results-count");
const problemList = document.getElementById("problem-list");
const emptyState = document.getElementById("empty-state");
const loadMoreButton = document.getElementById("load-more");
const resetFiltersButton = document.getElementById("reset-filters");
const PAGE_SIZE = 50;

let problems = [];
let filteredProblems = [];
let visibleCount = PAGE_SIZE;
let companyIconObserver;

function populateFilter(select, values) {
  const fragment = document.createDocumentFragment();
  for (const value of values) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = value;
    fragment.appendChild(option);
  }
  select.appendChild(fragment);
}

function createProblemCard(problem) {
  const card = document.createElement("article");
  card.className = "problem-card";

  const heading = document.createElement("div");
  heading.className = "problem-heading";

  const title = document.createElement("a");
  title.className = "problem-title";
  title.href = problem.link;
  title.target = "_blank";
  title.rel = "noreferrer";
  title.textContent = problem.title;

  const difficulty = document.createElement("span");
  difficulty.className = `difficulty ${problem.difficulty}`;
  difficulty.textContent = problem.difficulty;
  heading.append(title, difficulty);

  const companies = document.createElement("div");
  companies.className = "problem-companies";
  for (const company of problem.companies.slice(0, 3)) {
    const chip = document.createElement("span");
    chip.className = "company-chip";
    chip.title = `${company.name}: ${company.frequency}% interview frequency`;
    chip.appendChild(CompanyProblemSearch.createCompanyIcon(company.name));

    const name = document.createElement("span");
    name.className = "company-chip-name";
    name.textContent = company.name;
    chip.appendChild(name);

    const frequency = document.createElement("span");
    frequency.className = "company-chip-frequency";
    frequency.textContent = `${company.frequency}%`;
    chip.appendChild(frequency);
    companies.appendChild(chip);
  }
  if (problem.companies.length > 3) {
    const more = document.createElement("span");
    more.className = "company-more";
    more.textContent = `+${problem.companies.length - 3} more`;
    companies.appendChild(more);
  }

  card.append(heading, companies);
  return card;
}

function applyFilters() {
  const query = searchInput.value.trim().toLocaleLowerCase();
  const selectedCompany = companyFilter.value;
  const selectedDifficulty = difficultyFilter.value;
  const selectedTopic = topicFilter.value;

  filteredProblems = problems.filter((problem) => {
    const matchesQuery = !query ||
      problem.title.toLocaleLowerCase().includes(query) ||
      problem.companies.some((company) => company.name.toLocaleLowerCase().includes(query));
    const matchesCompany = !selectedCompany ||
      problem.companies.some((company) => company.name === selectedCompany);
    const matchesDifficulty = !selectedDifficulty || problem.difficulty === selectedDifficulty;
    const matchesTopic = !selectedTopic || problem.topics.includes(selectedTopic);
    return matchesQuery && matchesCompany && matchesDifficulty && matchesTopic;
  });

  visibleCount = PAGE_SIZE;
  renderProblems();
}

function renderProblems() {
  companyIconObserver?.disconnect();
  const visibleProblems = filteredProblems.slice(0, visibleCount);
  const fragment = document.createDocumentFragment();
  for (const problem of visibleProblems) {
    fragment.appendChild(createProblemCard(problem));
  }
  problemList.replaceChildren(fragment);

  resultsCount.textContent = `Showing ${visibleProblems.length.toLocaleString()} of ${filteredProblems.length.toLocaleString()} problems`;
  emptyState.hidden = filteredProblems.length > 0;
  loadMoreButton.hidden = visibleCount >= filteredProblems.length;
  loadMoreButton.textContent = `Load ${Math.min(PAGE_SIZE, filteredProblems.length - visibleCount).toLocaleString()} more`;
  companyIconObserver = CompanyProblemSearch.observeCompanyIcons(problemList);
}

searchInput.addEventListener("input", applyFilters);
for (const filter of [companyFilter, difficultyFilter, topicFilter]) {
  filter.addEventListener("change", applyFilters);
}

loadMoreButton.addEventListener("click", () => {
  visibleCount += PAGE_SIZE;
  renderProblems();
});

resetFiltersButton.addEventListener("click", () => {
  searchInput.value = "";
  companyFilter.value = "";
  difficultyFilter.value = "";
  topicFilter.value = "";
  applyFilters();
});

CompanyProblemSearch.load()
  .then((data) => {
    problems = data.sort((first, second) => first.title.localeCompare(second.title));
    populateFilter(companyFilter, [...new Set(problems.flatMap((problem) =>
      problem.companies.map((company) => company.name)
    ))].sort((first, second) => first.localeCompare(second)));
    populateFilter(topicFilter, [...new Set(problems.flatMap((problem) => problem.topics))]
      .sort((first, second) => first.localeCompare(second)));
    searchInput.value = new URLSearchParams(window.location.search).get("q") || "";
    applyFilters();
  })
  .catch((error) => {
    resultsCount.textContent = "Problem data could not be loaded.";
    console.error("LeetCode Company Insights: unable to load problem list.", error);
  });
