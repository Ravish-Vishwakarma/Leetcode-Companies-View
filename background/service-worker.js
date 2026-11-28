const COMPANY_DOMAINS = {
  amazon: "amazon.com",
  google: "google.com",
  meta: "meta.com",
  facebook: "meta.com",
  microsoft: "microsoft.com",
  uber: "uber.com",
  bloomberg: "bloomberg.com",
  apple: "apple.com",
  netflix: "netflix.com",
  adobe: "adobe.com",
  bytedance: "bytedance.com",
  "goldman sachs": "goldmansachs.com",
  oracle: "oracle.com",
  linkedin: "linkedin.com",
  yahoo: "yahoo.com",
  flipkart: "flipkart.com",
  phonepe: "phonepe.com",
  salesforce: "salesforce.com",
  swiggy: "swiggy.com",
  zomato: "zomato.com",
  meesho: "meesho.com",
  paytm: "paytm.com",
  groww: "groww.in",
  myntra: "myntra.com",
  "jpmorgan chase": "jpmorganchase.com",
  tcs: "tcs.com",
  infosys: "infosys.com",
  wipro: "wipro.com",
  accenture: "accenture.com",
  cognizant: "cognizant.com",
  capgemini: "capgemini.com",
  "walmart labs": "walmart.com",
  "capital one": "capitalone.com",
  doordash: "doordash.com",
  tiktok: "tiktok.com"
};
const companyIconCache = new Map();
const pendingCompanyIcons = new Map();

function getCompanyDomain(company) {
  const normalized = company.trim().toLowerCase();
  const mappedDomain = Object.prototype.hasOwnProperty.call(COMPANY_DOMAINS, normalized)
    ? COMPANY_DOMAINS[normalized]
    : undefined;
  if (mappedDomain) {
    return mappedDomain;
  }

  const guessedDomain = normalized.replace(/[^a-z0-9]/g, "");
  if (!guessedDomain) {
    throw new Error("No website domain is available for this company.");
  }
  return `${guessedDomain}.com`;
}

async function readBlobAsDataUrl(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return `data:${blob.type};base64,${btoa(binary)}`;
}

function getCompanyIcon(company) {
  const domain = getCompanyDomain(company);
  if (companyIconCache.has(domain)) {
    return Promise.resolve(companyIconCache.get(domain));
  }
  if (pendingCompanyIcons.has(domain)) {
    return pendingCompanyIcons.get(domain);
  }

  const url = new URL("https://www.google.com/s2/favicons");
  url.searchParams.set("domain", domain);
  url.searchParams.set("sz", "32");
  const request = fetch(url.toString())
    .then((response) => {
      if (!response.ok) {
        throw new Error(`Favicon request failed (${response.status}).`);
      }
      return response.blob();
    })
    .then((blob) => {
      if (!blob.type.startsWith("image/") || blob.size > 200000) {
        throw new Error("The favicon service returned an invalid image.");
      }
      return readBlobAsDataUrl(blob);
    })
    .then((dataUrl) => {
      companyIconCache.set(domain, dataUrl);
      return dataUrl;
    })
    .finally(() => pendingCompanyIcons.delete(domain));
  pendingCompanyIcons.set(domain, request);
  return request;
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === "FETCH_COMPANY_ICON") {
    if (typeof message.company !== "string" || !message.company.trim() || message.company.length > 100) {
      sendResponse({ ok: false, error: "Invalid company name." });
      return false;
    }

    getCompanyIcon(message.company)
      .then((dataUrl) => sendResponse({ ok: true, dataUrl }))
      .catch((error) => {
        const errorMessage = error instanceof Error ? error.message : String(error);
        console.warn("LeetCode Company Insights: unable to fetch company favicon.", errorMessage);
        sendResponse({ ok: false, error: errorMessage });
      });
    return true;
  }

  if (message?.type !== "OPEN_COMPANY_PANEL") {
    return false;
  }

  const tabId = sender.tab?.id;
  const slug = message.slug;
  if (typeof tabId !== "number" || typeof slug !== "string" || !/^[a-z0-9-]+$/.test(slug)) {
    sendResponse({ ok: false, error: "Invalid problem or tab." });
    return false;
  }

  (async () => {
    try {
      await chrome.sidePanel.open({ tabId });
      await chrome.sidePanel.setOptions({
        tabId,
        path: `sidepanel/sidepanel.html?slug=${encodeURIComponent(slug)}`,
        enabled: true
      });
      sendResponse({ ok: true });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.error("LeetCode Company Insights: unable to open company side panel.", errorMessage);
      sendResponse({ ok: false, error: errorMessage });
    }
  })();
  return true;
});
