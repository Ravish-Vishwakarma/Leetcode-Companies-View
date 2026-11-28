const pageTitleElement = document.getElementById("page-title");
const problemCountElement = document.getElementById("problem-count");
const panelHomeElement = document.getElementById("panel-home");
const panelMessageElement = document.getElementById("panel-message");
const panelLinkElement = document.querySelector(".panel-link");
const detailsElement = document.getElementById("problem-details");
const problemTitleElement = document.getElementById("problem-title");
const problemMetaElement = document.getElementById("problem-meta");
const topicListElement = document.getElementById("topic-list");
const companyListElement = document.getElementById("company-list");
let problems = [];
let companyIconObserver;

panelLinkElement.addEventListener("click", (event) => {
  event.preventDefault();
  chrome.runtime.sendMessage({ type: "OPEN_PROBLEM_EXPLORER", query: "" }, (response) => {
    if (!chrome.runtime.lastError && response?.ok) {
      return;
    }
    const error = chrome.runtime.lastError?.message || response?.error || "Unknown error";
    panelMessageElement.textContent = `Could not open the problem explorer: ${error}`;
    console.error("LeetCode Company Insights: unable to open the problem explorer.", error);
  });
});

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
  panelHomeElement.hidden = true;
  detailsElement.hidden = false;
  companyIconObserver?.disconnect();
  companyIconObserver = CompanyProblemSearch.observeCompanyIcons(companyListElement, companyListElement);
}

CompanyProblemSearch.load()
  .then((data) => {
    problems = data;
    const params = new URLSearchParams(window.location.search);
    const slug = params.get("slug");
    const problem = slug ? problems.find((item) => item.slug === slug) : undefined;
    if (problem) {
      renderProblemDetails(problem);
    } else if (slug) {
      pageTitleElement.textContent = "Company details";
      problemCountElement.textContent = "Unavailable";
      panelHomeElement.hidden = true;
      problemTitleElement.textContent = "No company data found";
      problemMetaElement.textContent = "This problem is not included in the bundled data.";
      topicListElement.replaceChildren();
      companyListElement.replaceChildren();
      detailsElement.hidden = false;
    } else {
      pageTitleElement.textContent = "Company details";
      problemCountElement.textContent = "";
    }
  })
  .catch((error) => {
    panelMessageElement.textContent = "Company data could not be loaded.";
    console.error("LeetCode Company Insights: unable to load company data.", error);
  });
