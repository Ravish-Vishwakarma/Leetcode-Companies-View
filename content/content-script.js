const WIDGET_CLASS = "lc-company-widget";
const INLINE_COMPANY_COUNT = CompanyProblemSearch.inlineCompanyCount;

let problemData;
let dataPromise;
let currentSlug = "";
let renderTimer;
let companyIconObserver;

function removeCompanyWidgets() {
  companyIconObserver?.disconnect();
  companyIconObserver = undefined;
  document.querySelectorAll(`.${WIDGET_CLASS}`).forEach((widget) => widget.remove());
}

function getProblemSlug() {
  return location.pathname.match(/^\/problems\/([^/]+)/)?.[1] || "";
}

function loadProblemData() {
  if (!dataPromise) {
    dataPromise = CompanyProblemSearch.load()
      .then((problems) => {
        const data = Object.fromEntries(problems.map((problem) => [problem.slug, problem]));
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

function createCompanyWidget(problem, panelError) {
  const slug = currentSlug;
  const widget = document.createElement("div");
  widget.className = WIDGET_CLASS;
  widget.setAttribute("aria-label", `Top ${Math.min(INLINE_COMPANY_COUNT, problem.companies.length)} companies by interview frequency`);

  for (const company of problem.companies.slice(0, INLINE_COMPANY_COUNT)) {
    const tag = document.createElement("span");
    tag.className = "lc-company-tag";
    tag.title = `${company.name}: ${company.frequency}% frequency`;
    tag.appendChild(CompanyProblemSearch.createCompanyIcon(company.name));

    const name = document.createElement("span");
    name.textContent = company.name;
    tag.appendChild(name);

    const frequency = document.createElement("span");
    frequency.className = "lc-company-frequency";
    frequency.textContent = `${company.frequency}%`;
    tag.appendChild(frequency);
    widget.appendChild(tag);
  }

  const remainingCount = problem.companies.length - INLINE_COMPANY_COUNT;
  if (remainingCount > 0) {
    const moreButton = document.createElement("button");
    moreButton.className = "lc-company-more";
    moreButton.type = "button";
    moreButton.textContent = `+${remainingCount} more`;
    moreButton.title = `Show ${remainingCount} more companies in the side panel`;
    moreButton.setAttribute("aria-label", `Show ${remainingCount} more companies in the side panel`);
    if (panelError) {
      moreButton.disabled = true;
      moreButton.title = `Could not prepare company details: ${panelError}`;
      moreButton.setAttribute("aria-label", "Company details panel unavailable");
    } else {
      moreButton.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        chrome.runtime.sendMessage(
          { type: "OPEN_COMPANY_PANEL", slug },
          (response) => {
            if (chrome.runtime.lastError || !response?.ok) {
              const error = chrome.runtime.lastError?.message || response?.error || "Unknown error";
              moreButton.textContent = "Open failed";
              moreButton.title = `Could not open company details: ${error}`;
              console.error("LeetCode Company Insights: unable to open company details.", error);
            }
          }
        );
      });
    }
    widget.appendChild(moreButton);
  }
  return widget;
}

async function renderCompanyWidget() {
  const slug = getProblemSlug();
  if (!slug) {
    removeCompanyWidgets();
    currentSlug = "";
    return;
  }
  if (slug !== currentSlug) {
    currentSlug = slug;
    removeCompanyWidgets();
  }

  const data = problemData || await loadProblemData();
  if (slug !== currentSlug || !data) {
    return;
  }

  const problem = Object.prototype.hasOwnProperty.call(data, slug) ? data[slug] : undefined;
  if (!problem) {
    removeCompanyWidgets();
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

  let panelError;
  if (problem.companies.length > INLINE_COMPANY_COUNT) {
    try {
      const response = await chrome.runtime.sendMessage({ type: "CONFIGURE_COMPANY_PANEL", slug });
      if (!response?.ok) {
        throw new Error(response?.error || "No response from the extension service worker.");
      }
    } catch (error) {
      panelError = String(error);
      console.error("LeetCode Company Insights: unable to prepare company details.", error);
    }
  }
  if (slug !== currentSlug || !title.isConnected) {
    return;
  }

  const widget = createCompanyWidget(problem, panelError);
  widget.dataset.slug = slug;
  title.insertAdjacentElement("afterend", widget);
  companyIconObserver = CompanyProblemSearch.observeCompanyIcons(widget);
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
