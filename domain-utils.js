/* Shared domain and company matching helpers. No external library is required. */
(function attachCompanyMatcher(global) {
  "use strict";

  const GENERIC_LABELS = new Set([
    "com", "org", "net", "co", "gov", "edu", "mil", "int", "any"
  ]);

  // Common second-level public suffixes. Exact company domains are preferred;
  // this list exists only to keep the older company-slug list working reasonably.
  const MULTI_PART_SUFFIXES = new Set([
    "co.uk", "org.uk", "gov.uk", "ac.uk", "sch.uk", "me.uk",
    "com.au", "net.au", "org.au", "edu.au", "gov.au",
    "co.in", "firm.in", "net.in", "org.in", "gen.in", "ind.in",
    "co.nz", "net.nz", "org.nz", "ac.nz", "govt.nz",
    "co.jp", "ne.jp", "or.jp", "ac.jp", "go.jp",
    "com.sg", "net.sg", "org.sg", "gov.sg", "edu.sg",
    "com.my", "net.my", "org.my", "gov.my", "edu.my",
    "com.br", "net.br", "org.br", "com.mx", "com.ar", "com.uk", "net.uk", "org.uk",
    "com.cn", "net.cn", "org.cn", "gov.cn", "com.hk", "com.tw",
    "com.tr", "com.sa", "com.ae", "co.za", "org.za", "co.kr",
    "or.kr", "com.ph", "com.vn", "com.id", "co.id", "web.id",
    "com.th", "co.th", "com.pk", "com.bd", "com.ng", "com.eg",
    "co.il", "org.il", "net.il", "com.ua", "com.pl", "com.pt",
    "com.es", "com.fr", "com.de", "com.it", "com.nl"
  ]);

  function cleanHostname(hostname) {
    return String(hostname || "")
      .trim()
      .toLowerCase()
      .replace(/^www\./, "")
      .replace(/\.$/, "");
  }

  function normalizeDomainInput(input) {
    const raw = String(input || "").trim();
    if (!raw) throw new Error("Enter a website address.");

    let parsed;
    try {
      parsed = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`);
    } catch {
      throw new Error("That address does not look valid. Try example.com.");
    }

    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      throw new Error("Only http and https website addresses are supported.");
    }

    const hostname = cleanHostname(parsed.hostname);
    if (!hostname || hostname === "localhost" || !hostname.includes(".")) {
      throw new Error("Enter a public website domain, such as example.com.");
    }
    if (hostname.length > 253 || hostname.split(".").some((part) => !part || part.length > 63)) {
      throw new Error("That domain is not valid.");
    }
    return hostname;
  }

  function domainMatches(hostname, domain) {
    const host = cleanHostname(hostname);
    const target = cleanHostname(domain);
    return Boolean(host && target && (host === target || host.endsWith(`.${target}`)));
  }

  function registrableLabel(hostname) {
    const host = cleanHostname(hostname);
    if (!host || host === "localhost" || /^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return "";

    const parts = host.split(".");
    if (parts.length < 2) return "";

    const lastTwo = parts.slice(-2).join(".");
    if (MULTI_PART_SUFFIXES.has(lastTwo)) {
      return parts.length >= 3 ? parts[parts.length - 3] : "";
    }
    return parts[parts.length - 2];
  }

  function slugify(value) {
    return String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  }

  function getCompanyRecords(data) {
    if (Array.isArray(data)) return data;
    if (data && Array.isArray(data.companies)) return data.companies;
    return [];
  }

  function findCompanyMatch(hostname, data, customDomains) {
    const host = cleanHostname(hostname);
    if (!host) return null;

    for (const customEntry of (Array.isArray(customDomains) ? customDomains : [])) {
      const domain = typeof customEntry === "string" ? customEntry : customEntry?.domain;
      if (domain && domainMatches(host, domain)) {
        return {
          type: "custom",
          name: typeof customEntry === "string" ? domain : (customEntry.name || domain),
          domain: cleanHostname(domain),
          reason: "You added this website to your personal block list."
        };
      }
    }

    const records = getCompanyRecords(data);
    const label = slugify(registrableLabel(host));

    for (const record of records) {
      if (typeof record === "string") {
        const value = record.trim();
        if (!value) continue;

        // A dotted string is treated as an explicit domain. A bare string is
        // treated as a legacy company slug, never as a substring match.
        if (value.includes(".")) {
          if (domainMatches(host, value)) {
            return { type: "listed", name: value, domain: value, reason: "This domain is in the project's company list." };
          }
        } else {
          const slug = slugify(value);
          if (slug && !GENERIC_LABELS.has(slug) && slug === label) {
            return { type: "listed", name: value, domain: host, reason: "The registered domain label matches an entry in the project's legacy company list." };
          }
        }
        continue;
      }

      if (!record || typeof record !== "object") continue;
      const domains = Array.isArray(record.domains) ? record.domains : [];
      const explicitDomain = domains.find((domain) => domainMatches(host, domain));
      if (explicitDomain) {
        return {
          type: "listed",
          name: record.name || record.id || explicitDomain,
          domain: cleanHostname(explicitDomain),
          reason: record.reason || record.description || "This domain is in the project's company list.",
          sources: Array.isArray(record.sources) ? record.sources : [],
          lastVerified: record.lastVerified || ""
        };
      }

      const aliases = [record.id, record.name, ...(Array.isArray(record.aliases) ? record.aliases : [])]
        .filter(Boolean)
        .map(slugify);
      if (label && aliases.includes(label)) {
        return {
          type: "listed",
          name: record.name || record.id || label,
          domain: host,
          reason: record.reason || record.description || "The domain label matches an entry in the project's company list.",
          sources: Array.isArray(record.sources) ? record.sources : [],
          lastVerified: record.lastVerified || ""
        };
      }
    }
    return null;
  }

  function isAllowed(hostname, allowedDomains) {
    return (Array.isArray(allowedDomains) ? allowedDomains : [])
      .some((domain) => domainMatches(hostname, typeof domain === "string" ? domain : domain?.domain));
  }

  global.CompanyMatcher = {
    cleanHostname,
    normalizeDomainInput,
    domainMatches,
    registrableLabel,
    getCompanyRecords,
    findCompanyMatch,
    isAllowed
  };
})(globalThis);
