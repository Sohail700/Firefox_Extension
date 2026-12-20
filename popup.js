(() => {
  "use strict";

  const api = globalThis.browser || globalThis.chrome;
  const matcher = globalThis.CompanyMatcher;

  const $ = (selector) => document.querySelector(selector);

  const elements = {
    siteHost: $("#site-host"),
    siteStatus: $("#site-status"),
    statusDot: $("#status-dot"),
    matchDetail: $("#match-detail"),
    sourceLinks: $("#source-links"),
    autoBlock: $("#auto-block"),
    customUrl: $("#custom-url"),
    addForm: $("#add-form"),
    formMessage: $("#form-message"),
    customList: $("#custom-list"),
    allowList: $("#allow-list"),
    addCurrent: $("#add-current"),
    allowCurrent: $("#allow-current"),
  };

  const defaults = {
    autoBlock: true,
    customDomains: [],
    allowedDomains: [],
  };

  let currentTab = null;
  let currentHost = "";
  let companyData = [];
  let settings = { ...defaults };

  async function loadCompanyData() {
    const response = await fetch(api.runtime.getURL("companies.json"), {
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error("Could not load companies.json.");
    }

    return response.json();
  }

  function setStatus(message, type = "") {
    elements.siteStatus.textContent = message;
    elements.statusDot.className = `status-dot ${type}`.trim();
  }

  function showFormMessage(message, isError = false) {
    elements.formMessage.textContent = message;
    elements.formMessage.classList.toggle("error", isError);
  }

  function renderDomainList(container, values, listType) {
    container.replaceChildren();

    if (!values.length) {
      const empty = document.createElement("p");
      empty.className = "empty-state";

      empty.textContent =
        listType === "custom"
          ? "No custom websites added yet."
          : "No websites are always allowed.";

      container.appendChild(empty);
      return;
    }

    values.forEach((entry) => {
      const domain = typeof entry === "string" ? entry : entry.domain;

      if (!domain) return;

      const row = document.createElement("div");
      row.className = "domain-item";

      const label = document.createElement("span");
      label.textContent = domain;

      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "remove-button";

      remove.textContent = listType === "custom" ? "Remove" : "Unallow";

      remove.setAttribute("aria-label", `${remove.textContent} ${domain}`);

      remove.addEventListener("click", () => removeDomain(domain, listType));

      row.append(label, remove);
      container.appendChild(row);
    });
  }

  function renderSettings() {
    elements.autoBlock.checked = settings.autoBlock !== false;

    renderDomainList(
      elements.customList,
      settings.customDomains || [],
      "custom",
    );

    renderDomainList(
      elements.allowList,
      settings.allowedDomains || [],
      "allowed",
    );
  }

  function currentMatch() {
    return matcher.findCompanyMatch(
      currentHost,
      companyData,
      settings.customDomains,
    );
  }

  function isCurrentAllowed() {
    return matcher.isAllowed(currentHost, settings.allowedDomains);
  }

  function renderSourceLinks(match) {
    elements.sourceLinks.replaceChildren();

    if (!match) return;

    const sources = Array.isArray(match.sources) ? match.sources : [];

    sources.forEach((source, index) => {
      try {
        const url = new URL(source);

        if (url.protocol !== "https:" && url.protocol !== "http:") {
          return;
        }

        const link = document.createElement("a");
        link.href = url.href;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = `Source ${index + 1}`;
        link.title = url.hostname;

        elements.sourceLinks.appendChild(link);
      } catch {
        // Ignore invalid source URLs.
      }
    });

    if (match.lastVerified) {
      const verified = document.createElement("small");
      verified.textContent = `Reviewed: ${match.lastVerified}`;

      elements.sourceLinks.appendChild(verified);
    }

    if (!sources.length && match.type === "listed") {
      const missing = document.createElement("small");

      missing.textContent = "No evidence links provided for this entry.";

      elements.sourceLinks.appendChild(missing);
    }
  }

  function renderCurrentSite() {
    if (!currentHost) {
      elements.siteHost.textContent = "This browser page cannot be checked";

      setStatus("Open a regular website to check it");

      elements.matchDetail.textContent =
        "Browser settings pages and some internal pages cannot be inspected.";

      renderSourceLinks(null);

      elements.addCurrent.disabled = true;
      elements.allowCurrent.disabled = true;

      return;
    }

    elements.siteHost.textContent = currentHost;

    elements.addCurrent.disabled = false;
    elements.allowCurrent.disabled = false;

    if (isCurrentAllowed()) {
      setStatus("Always allowed on this device", "good");

      elements.matchDetail.textContent =
        "This domain is on your allow list, so the automatic warning will not appear.";

      renderSourceLinks(null);

      elements.allowCurrent.textContent = "Remove allow";
      return;
    }

    elements.allowCurrent.textContent = "Always allow";

    const match = currentMatch();

    if (!match) {
      setStatus("No match found", "good");

      elements.matchDetail.textContent =
        "This domain did not match the current company list or your custom block list.";

      renderSourceLinks(null);
      return;
    }

    // Custom websites added by the user.
    if (match.type === "custom") {
      setStatus(
        settings.autoBlock
          ? "On your personal block list"
          : "On your list · auto-block is off",
        "warn",
      );

      elements.matchDetail.textContent = `${match.name || currentHost} is on your personal block list.`;
    } else {
      // Company found in the predefined companies.json list.
      setStatus("This company supports Israel in Genocide.", "warn");

      elements.matchDetail.textContent = `${match.name || currentHost} is included in your company awareness list.`;
    }

    renderSourceLinks(match);
  }

  async function refresh() {
    [settings, companyData] = await Promise.all([
      api.storage.local.get(defaults),
      loadCompanyData(),
    ]);

    renderSettings();
    renderCurrentSite();
  }

  async function addDomain(domainInput) {
    let domain;

    try {
      domain = matcher.normalizeDomainInput(domainInput);
    } catch (error) {
      showFormMessage(error.message, true);
      return;
    }

    const customDomains = Array.isArray(settings.customDomains)
      ? [...settings.customDomains]
      : [];

    if (
      customDomains.some((item) =>
        matcher.domainMatches(
          domain,
          typeof item === "string" ? item : item.domain,
        ),
      )
    ) {
      showFormMessage(`${domain} is already in your custom list.`, true);
      return;
    }

    customDomains.push(domain);

    const allowedDomains = (settings.allowedDomains || []).filter((entry) => {
      const allowed = typeof entry === "string" ? entry : entry?.domain;

      return (
        !allowed ||
        (!matcher.domainMatches(domain, allowed) &&
          !matcher.domainMatches(allowed, domain))
      );
    });

    await api.storage.local.set({
      customDomains,
      allowedDomains,
    });

    settings.customDomains = customDomains;
    settings.allowedDomains = allowedDomains;

    elements.customUrl.value = "";

    showFormMessage(`${domain} saved. It will be checked on future visits.`);

    renderSettings();
    renderCurrentSite();
  }

  async function removeDomain(domain, listType) {
    const key = listType === "custom" ? "customDomains" : "allowedDomains";

    const values = (Array.isArray(settings[key]) ? settings[key] : []).filter(
      (item) => {
        const value = typeof item === "string" ? item : item?.domain;

        return value !== domain;
      },
    );

    await api.storage.local.set({
      [key]: values,
    });

    settings[key] = values;

    renderSettings();
    renderCurrentSite();
  }

  async function toggleAllowCurrent() {
    if (!currentHost) return;

    if (isCurrentAllowed()) {
      const matchingEntry = (settings.allowedDomains || []).find((entry) => {
        const domain = typeof entry === "string" ? entry : entry?.domain;

        return domain && matcher.domainMatches(currentHost, domain);
      });

      const domainToRemove =
        typeof matchingEntry === "string"
          ? matchingEntry
          : matchingEntry?.domain;

      if (domainToRemove) {
        await removeDomain(domainToRemove, "allowed");
      }

      return;
    }

    const allowedDomains = [...(settings.allowedDomains || []), currentHost];

    await api.storage.local.set({ allowedDomains });

    settings.allowedDomains = allowedDomains;

    renderSettings();
    renderCurrentSite();
  }

  async function init() {
    try {
      const tabs = await api.tabs.query({
        active: true,
        currentWindow: true,
      });

      currentTab = tabs?.[0] || null;

      if (currentTab?.url) {
        try {
          const parsed = new URL(currentTab.url);

          if (parsed.protocol === "http:" || parsed.protocol === "https:") {
            currentHost = matcher.cleanHostname(parsed.hostname);
          }
        } catch {
          currentHost = "";
        }
      }

      await refresh();
    } catch (error) {
      console.error("Company URL Checker:", error);

      setStatus("Could not load extension data", "block");

      elements.matchDetail.textContent =
        error.message ||
        "Check that companies.json exists and contains valid JSON.";
    }
  }

  elements.autoBlock.addEventListener("change", async () => {
    settings.autoBlock = elements.autoBlock.checked;

    await api.storage.local.set({
      autoBlock: settings.autoBlock,
    });

    renderCurrentSite();
  });

  elements.addForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    await addDomain(elements.customUrl.value);
  });

  elements.addCurrent.addEventListener("click", async () => {
    if (currentHost) {
      await addDomain(currentHost);
    }
  });

  elements.allowCurrent.addEventListener("click", toggleAllowCurrent);

  init();
})();
