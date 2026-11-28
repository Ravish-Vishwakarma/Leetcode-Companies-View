const COMPANY_DOMAINS = {
  accenture: "accenture.com",
  adobe: "adobe.com",
  amazon: "amazon.com",
  apple: "apple.com",
  "aqr capital management": "aqr.com",
  bloomberg: "bloomberg.com",
  "booking.com": "booking.com",
  bytedance: "bytedance.com",
  "capital one": "capitalone.com",
  capgemini: "capgemini.com",
  cognizant: "cognizant.com",
  doordash: "doordash.com",
  facebook: "meta.com",
  flipkart: "flipkart.com",
  google: "google.com",
  "goldman sachs": "goldmansachs.com",
  groww: "groww.in",
  infosys: "infosys.com",
  "jpmorgan chase": "jpmorganchase.com",
  linkedin: "linkedin.com",
  lti: "ltimindtree.com",
  lucid: "lucidmotors.com",
  meesho: "meesho.com",
  meta: "meta.com",
  microsoft: "microsoft.com",
  myntra: "myntra.com",
  netflix: "netflix.com",
  oracle: "oracle.com",
  paytm: "paytm.com",
  phonepe: "phonepe.com",
  salesforce: "salesforce.com",
  swiggy: "swiggy.com",
  tcs: "tcs.com",
  tiktok: "tiktok.com",
  uber: "uber.com",
  "walmart labs": "walmart.com",
  weride: "weride.ai",
  wipro: "wipro.com",
  "works applications": "worksap.com",
  yahoo: "yahoo.com",
  zomato: "zomato.com"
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
      if (response.status === 404) {
        return null;
      }
      if (!response.ok) {
        throw new Error(`Favicon request failed (${response.status}).`);
      }
      return response.blob();
    })
    .then((blob) => {
      if (blob === null) {
        return null;
      }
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

function getCompanyPanelPath(slug) {
  return `sidepanel/sidepanel.html?slug=${encodeURIComponent(slug)}`;
}

function isValidPanelRequest(tabId, slug) {
  return typeof tabId === "number" &&
    typeof slug === "string" &&
    /^[a-z0-9-]+$/.test(slug);
}

function isLeetCodeProblemTab(tab, slug) {
  if (typeof tab?.url !== "string") {
    return false;
  }

  try {
    const url = new URL(tab.url);
    const match = url.pathname.match(/^\/problems\/([a-z0-9-]+)(?:\/|$)/i);
    return url.protocol === "https:" &&
      ["leetcode.com", "leetcode.cn"].includes(url.hostname) &&
      match?.[1].toLowerCase() === slug;
  } catch {
    return false;
  }
}

async function getValidProblemTab(tabId, slug, senderTab) {
  const tab = senderTab || await chrome.tabs.get(tabId);
  if (!isLeetCodeProblemTab(tab, slug)) {
    throw new Error("The selected tab is not this LeetCode problem.");
  }
  return tab;
}

function respondWithExtensionError(error, sendResponse) {
  const errorMessage = error instanceof Error ? error.message : String(error);
  console.error("LeetCode Company Insights: extension operation failed.", errorMessage);
  sendResponse({ ok: false, error: errorMessage });
}

async function openProblemExplorer(query) {
  const [activeTab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  if (typeof activeTab?.id !== "number" || typeof activeTab.windowId !== "number") {
    throw new Error("Could not find the active browser tab.");
  }

  const explorerUrl = new URL(chrome.runtime.getURL("problems/problems.html"));
  explorerUrl.searchParams.set("q", query);
  await chrome.tabs.create({ url: explorerUrl.href });

  const sidePanelContexts = await chrome.runtime.getContexts({
    contextTypes: ["SIDE_PANEL"],
    windowIds: [activeTab.windowId]
  });
  if (sidePanelContexts.length === 0) {
    return;
  }

  try {
    await chrome.sidePanel.close({ tabId: activeTab.id });
  } catch (tabCloseError) {
    try {
      await chrome.sidePanel.close({ windowId: activeTab.windowId });
    } catch (windowCloseError) {
      const tabError = tabCloseError instanceof Error ? tabCloseError.message : String(tabCloseError);
      const windowError = windowCloseError instanceof Error ? windowCloseError.message : String(windowCloseError);
      throw new Error(`Could not close the side panel: ${tabError}; ${windowError}`);
    }
  }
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

  if (message?.type === "CONFIGURE_COMPANY_PANEL") {
    const tabId = sender.tab?.id ?? message.tabId;
    const slug = message.slug;
    if (!isValidPanelRequest(tabId, slug)) {
      sendResponse({ ok: false, error: "Invalid problem or tab." });
      return false;
    }

    getValidProblemTab(tabId, slug, sender.tab)
      .then(() => chrome.sidePanel.setOptions({
        tabId,
        path: getCompanyPanelPath(slug),
        enabled: true
      }))
      .then(() => sendResponse({ ok: true }))
      .catch((error) => respondWithExtensionError(error, sendResponse));
    return true;
  }

  if (message?.type === "OPEN_PROBLEM_EXPLORER") {
    if (typeof message.query !== "string" || message.query.length > 500) {
      sendResponse({ ok: false, error: "Invalid problem explorer query." });
      return false;
    }

    openProblemExplorer(message.query)
      .then(() => sendResponse({ ok: true }))
      .catch((error) => respondWithExtensionError(error, sendResponse));
    return true;
  }

  if (message?.type !== "OPEN_COMPANY_PANEL") {
    return false;
  }

  const tabId = sender.tab?.id ?? message.tabId;
  const slug = message.slug;
  if (!isValidPanelRequest(tabId, slug)) {
    sendResponse({ ok: false, error: "Invalid problem or tab." });
    return false;
  }

  chrome.sidePanel.open({ tabId })
    .then(() => sendResponse({ ok: true }))
    .catch((error) => respondWithExtensionError(error, sendResponse));
  return true;
});
