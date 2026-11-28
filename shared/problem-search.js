const LOCAL_COMPANY_ICONS = {
  amazon: "reference/logo_amazon.png",
  google: "reference/logo_google.png",
  meta: "reference/logo_meta.png",
  facebook: "reference/logo_meta.png",
  microsoft: "reference/logo_microsoft.png"
};

function companyInitials(company) {
  const words = company.trim().split(/\s+/).filter(Boolean);
  if (words.length > 1) {
    return words.slice(0, 2).map((word) => word[0]).join("").toUpperCase();
  }
  return words[0]?.slice(0, 2).toUpperCase() || "?";
}

function showCompanyIconFallback(image) {
  image.hidden = true;
  const fallback = image.nextElementSibling;
  if (fallback) {
    fallback.hidden = false;
  }
}

function getLocalCompanyIcon(company) {
  const key = company.trim().toLowerCase();
  return Object.prototype.hasOwnProperty.call(LOCAL_COMPANY_ICONS, key)
    ? LOCAL_COMPANY_ICONS[key]
    : undefined;
}

window.CompanyProblemSearch = {
  inlineCompanyCount: 3,

  async load() {
    const stored = await chrome.storage.local.get("companyProblems");
    if (stored.companyProblems) {
      return Object.entries(stored.companyProblems).map(([slug, problem]) => ({ slug, ...problem }));
    }

    const response = await fetch(chrome.runtime.getURL("data/company-problems.json"));
    if (!response.ok) {
      throw new Error(`Company data request failed: ${response.status}`);
    }
    const data = await response.json();
    return Object.entries(data).map(([slug, problem]) => ({ slug, ...problem }));
  },

  createCompanyIcon(company) {
    const wrapper = document.createElement("span");
    wrapper.className = "lci-company-icon";
    wrapper.setAttribute("aria-hidden", "true");

    const image = document.createElement("img");
    image.className = "lci-company-icon-image";
    image.alt = "";
    image.loading = "lazy";
    image.dataset.companyIcon = company;
    image.addEventListener("load", () => {
      image.nextElementSibling.hidden = true;
      image.style.opacity = "1";
    }, { once: true });
    image.addEventListener("error", () => showCompanyIconFallback(image), { once: true });

    const fallback = document.createElement("span");
    fallback.className = "lci-company-icon-fallback";
    fallback.textContent = companyInitials(company);

    wrapper.append(image, fallback);
    return wrapper;
  },

  loadCompanyIcon(image) {
    const company = image.dataset.companyIcon;
    const localPath = getLocalCompanyIcon(company);
    if (localPath) {
      image.hidden = false;
      image.src = chrome.runtime.getURL(localPath);
      return;
    }

    chrome.runtime.sendMessage({ type: "FETCH_COMPANY_ICON", company }, (response) => {
      if (chrome.runtime.lastError || !response?.ok) {
        const error = chrome.runtime.lastError?.message || response?.error || "No favicon available.";
        console.warn(`LeetCode Company Insights: using initials for ${company}.`, error);
        showCompanyIconFallback(image);
        return;
      }
      if (!response.dataUrl) {
        showCompanyIconFallback(image);
        return;
      }
      image.hidden = false;
      image.src = response.dataUrl;
    });
  },

  observeCompanyIcons(container, root = null) {
    const images = container.querySelectorAll("img[data-company-icon]");
    if (images.length === 0) {
      return undefined;
    }

    if (!("IntersectionObserver" in window)) {
      images.forEach((image) => this.loadCompanyIcon(image));
      return undefined;
    }

    const observer = new IntersectionObserver((entries, currentObserver) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          currentObserver.unobserve(entry.target);
          this.loadCompanyIcon(entry.target);
        }
      }
    }, { root, rootMargin: "72px" });
    images.forEach((image) => observer.observe(image));
    return observer;
  }
};
