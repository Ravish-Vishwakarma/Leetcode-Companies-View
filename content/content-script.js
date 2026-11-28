const DATA_URL = chrome.runtime.getURL("data/company-problems.json");
const WIDGET_CLASS = "lc-company-widget";

let problemData;
let dataPromise;
let currentSlug = "";
let renderTimer;

function getProblemSlug() {
  return location.pathname.match(/^\/problems\/([^/]+)/)?.[1] || "";
}

function loadProblemData() {
  if (!dataPromise) {
    dataPromise = fetch(DATA_URL)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Company data request failed: ${response.status}`);
        }
        return response.json();
      })
      .then((data) => {
        problemData = data;
        return data;
      })
      .catch((error) => {
        console.error("LeetCode Company Insights: unable to load company data.", error);
        return undefined;
      });
  }
  return dataPromise;
}

function createCompanyWidget(problem) {
  const widget = document.createElement("section");
  widget.className = WIDGET_CLASS;
  widget.setAttribute("aria-label", "Company interview frequency");

  const heading = document.createElement("span");
  heading.className = "lc-company-widget-heading";
  heading.textContent = `Asked by ${problem.companies.length} companies`;
  widget.appendChild(heading);

  for (const company of problem.companies.slice(0, 20)) {
    const tag = document.createElement("span");
    tag.className = "lc-company-tag";
    tag.title = `${company.name}: ${company.frequency}% frequency`;

    const name = document.createElement("span");
    name.textContent = company.name;
    tag.appendChild(name);

    const frequency = document.createElement("span");
    frequency.className = "lc-company-frequency";
    frequency.textContent = `${company.frequency}%`;
    tag.appendChild(frequency);
    widget.appendChild(tag);
  }

  if (problem.companies.length > 20) {
    const more = document.createElement("span");
    more.className = "lc-company-more";
    more.textContent = `+${problem.companies.length - 20} more`;
    widget.appendChild(more);
  }

  return widget;
}

async function renderCompanyWidget() {
  const slug = getProblemSlug();
  if (!slug) {
    document.querySelectorAll(`.${WIDGET_CLASS}`).forEach((widget) => widget.remove());
    currentSlug = "";
    return;
  }
  if (slug !== currentSlug) {
    currentSlug = slug;
    document.querySelectorAll(`.${WIDGET_CLASS}`).forEach((widget) => widget.remove());
  }

  const data = problemData || await loadProblemData();
  if (slug !== currentSlug || !data) {
    return;
  }

  const problem = data[slug];
  if (!problem) {
    document.querySelectorAll(`.${WIDGET_CLASS}`).forEach((widget) => widget.remove());
    return;
  }

  const title = document.querySelector(".text-title-large, [data-cy='question-title']");
  if (!title?.parentElement) {
    return;
  }

  const existing = title.parentElement.querySelector(`:scope > .${WIDGET_CLASS}`);
  if (existing?.dataset.slug === slug) {
    return;
  }
  existing?.remove();

  const widget = createCompanyWidget(problem);
  widget.dataset.slug = slug;
  title.insertAdjacentElement("afterend", widget);
}

function scheduleRender() {
  clearTimeout(renderTimer);
  renderTimer = setTimeout(renderCompanyWidget, 250);
}

let observedUrl = location.href;
const observer = new MutationObserver(() => {
  if (location.href !== observedUrl) {
    observedUrl = location.href;
    currentSlug = "";
  }
  scheduleRender();
});
observer.observe(document.documentElement, { childList: true, subtree: true });
window.addEventListener("popstate", scheduleRender);
scheduleRender();
