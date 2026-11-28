const pageTitleElement = document.getElementById("page-title");
const searchInput = document.getElementById("search");
const resultsElement = document.getElementById("results");
const statusElement = document.getElementById("status");
const problemCountElement = document.getElementById("problem-count");
const detailsElement = document.getElementById("problem-details");
const searchViewElement = document.getElementById("search-view");
const problemTitleElement = document.getElementById("problem-title");
const problemMetaElement = document.getElementById("problem-meta");
const topicListElement = document.getElementById("topic-list");
const companyListElement = document.getElementById("company-list");
let problems = [];
let companyIconObserver;

function renderResults(query) {
  const matches = CompanyProblemSearch.filter(problems, query);
  resultsElement.replaceChildren();

  if (matches.length === 0) {
    statusElement.textContent = "No matching problems found.";
    return;
  }

  statusElement.textContent = `${matches.length.toLocaleString()} matching ${matches.length === 1 ? "problem" : "problems"}.`;
  const fragment = document.createDocumentFragment();
  for (const problem of matches) {
    fragment.appendChild(CompanyProblemSearch.createResult(problem));
  }
  resultsElement.appendChild(fragment);
}

function renderProblemDetails(problem) {
  pageTitleElement.textContent = "All companies";
  problemCountElement.textContent = `${problem.companies.length} companies`;
  problemTitleElement.textContent = problem.title;
  problemMetaElement.textContent = `${problem.difficulty} · ${problem.topics.length} topics`;

  topicListElement.replaceChildren();
  for (const topic of problem.topics) {
    const tag = document.createElement("span");
    tag.className = "topic-tag";
    tag.textContent = topic;
    topicListElement.appendChild(tag);
  }

  companyListElement.replaceChildren();
  const fragment = document.createDocumentFragment();
  for (const company of problem.companies) {
    const row = document.createElement("div");
    row.className = "company-row";

    const identity = document.createElement("div");
    identity.className = "company-identity";
    identity.appendChild(CompanyProblemSearch.createCompanyIcon(company.name));

    const name = document.createElement("span");
    name.className = "company-name";
    name.textContent = company.name;
    identity.appendChild(name);

    const frequency = document.createElement("span");
    frequency.className = "company-frequency";
    frequency.textContent = `${company.frequency}%`;

    row.append(identity, frequency);
    fragment.appendChild(row);
  }
  companyListElement.appendChild(fragment);
  searchViewElement.hidden = true;
  detailsElement.hidden = false;
  companyIconObserver?.disconnect();
  companyIconObserver = CompanyProblemSearch.observeCompanyIcons(companyListElement, companyListElement);
}

function renderSearchView(query) {
  searchInput.value = query;
  searchInput.addEventListener("input", () => renderResults(searchInput.value));
  renderResults(query);
  searchInput.focus();
}

CompanyProblemSearch.load()
  .then((data) => {
    problems = data;
    const params = new URLSearchParams(window.location.search);
    const slug = params.get("slug");
    const problem = slug ? problems.find((item) => item.slug === slug) : undefined;
    if (slug) {
      if (problem) {
        renderProblemDetails(problem);
      } else {
        pageTitleElement.textContent = "Company information";
        problemCountElement.textContent = "Unavailable";
        problemTitleElement.textContent = "No company data found";
        problemMetaElement.textContent = "This problem is not included in the bundled data.";
        topicListElement.replaceChildren();
        companyListElement.replaceChildren();
        searchViewElement.hidden = true;
        detailsElement.hidden = false;
      }
    } else {
      pageTitleElement.textContent = "All matching problems";
      problemCountElement.textContent = `${problems.length.toLocaleString()} problems`;
      renderSearchView(params.get("q") || "");
    }
  })
  .catch((error) => {
    statusElement.textContent = "Company data could not be loaded.";
    console.error("LeetCode Company Insights: unable to load company data.", error);
  });
