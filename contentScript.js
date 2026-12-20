/* Runs on HTTP/HTTPS pages.
   .il domains always show a non-dismissible warning.
*/
(() => {
  "use strict";

  const api = globalThis.browser || globalThis.chrome;
  const matcher = globalThis.CompanyMatcher;

  if (!api?.storage?.local || !matcher || !location.hostname) return;

  let overlayHost = null;
  let continuedForThisDocument = false;
  let companyDataPromise = null;

  function loadCompanyData() {
    if (!companyDataPromise) {
      companyDataPromise = fetch(api.runtime.getURL("companies.json"), {
        cache: "no-store",
      }).then((response) => {
        if (!response.ok) {
          throw new Error("Could not load companies.json");
        }
        return response.json();
      });
    }

    return companyDataPromise;
  }

  async function readSettings() {
    return api.storage.local.get({
      autoBlock: true,
      customDomains: [],
      allowedDomains: [],
    });
  }

  function removeOverlay() {
    if (overlayHost?.isConnected) {
      overlayHost.remove();
    }

    overlayHost = null;
  }

  function makeOverlay(match) {
    removeOverlay();

    if (!document.documentElement) return;

    const isIlDomain = match.type === "il-domain";

    overlayHost = document.createElement("div");
    overlayHost.setAttribute("data-company-url-checker", "true");

    const shadow = overlayHost.attachShadow({ mode: "closed" });

    const style = document.createElement("style");

    style.textContent = `
      :host {
        all: initial;
      }

      .screen {
        position: fixed;
        inset: 0;
        z-index: 2147483647;
        display: grid;
        place-items: center;
        padding: 24px;
        box-sizing: border-box;
        background: radial-gradient(
          circle at 50% 0%,
          #24463e 0,
          #142722 48%,
          #0d1715 100%
        );
        color: #f4ead4;
        font-family: Georgia, 'Times New Roman', serif;
        text-align: center;
      }

      .panel {
        width: min(540px, 100%);
        box-sizing: border-box;
        padding: 34px 30px;
        border: 1px solid #b99a5b;
        outline: 1px solid rgba(185,154,91,.32);
        outline-offset: 6px;
        background: linear-gradient(
          145deg,
          rgba(31,51,44,.98),
          rgba(18,31,27,.98)
        );
        box-shadow: 0 24px 90px rgba(0,0,0,.55);
      }

      .ornament {
        color: #d4b675;
        font-size: 25px;
        letter-spacing: 8px;
        margin-bottom: 14px;
      }

      .eyebrow {
        color: #d4b675;
        font: 700 10px/1.5 system-ui, sans-serif;
        letter-spacing: 2.5px;
        text-transform: uppercase;
      }

      h1 {
        margin: 12px 0 10px;
        color: #fff5df;
        font-size: clamp(25px, 5vw, 34px);
        line-height: 1.15;
      }

      .domain {
        display: inline-block;
        margin: 4px 0 16px;
        padding: 7px 12px;
        border: 1px solid rgba(212,182,117,.45);
        color: #e5d2a8;
        font: 600 12px/1.4 system-ui, sans-serif;
        overflow-wrap: anywhere;
      }

      p {
        margin: 8px auto;
        max-width: 440px;
        color: #e4dece;
        font: 14px/1.7 system-ui, sans-serif;
      }

      .note {
        margin-top: 18px;
        color: #bdb6a4;
        font-size: 11px;
      }

      .actions {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 10px;
        margin-top: 24px;
      }

      button {
        border: 1px solid #d4b675;
        padding: 11px 16px;
        cursor: pointer;
        font: 700 12px/1.2 system-ui, sans-serif;
        transition: transform .15s ease, background .15s ease;
      }

      button:hover {
        transform: translateY(-1px);
      }

      button:focus-visible {
        outline: 3px solid #fff;
        outline-offset: 3px;
      }

      .primary {
        background: #d4b675;
        color: #17241e;
      }

      .secondary {
        background: transparent;
        color: #f4ead4;
      }

      @media (prefers-reduced-motion: reduce) {
        button {
          transition: none;
        }
      }
    `;

    const panel = document.createElement("section");
    panel.className = "screen";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    panel.setAttribute("aria-labelledby", "cuc-title");

    panel.innerHTML = `
      <div class="panel">
        <div class="ornament" aria-hidden="true">✦ ◇ ✦</div>

        <div class="eyebrow">Company URL Checker</div>

        <h1 id="cuc-title">Pause before you browse</h1>

        <div class="domain" id="cuc-domain"></div>

        <p id="cuc-reason"></p>

        <p class="note">
          A listing is a prompt to review the available information.
          Check the sources and evidence before drawing conclusions.
        </p>

        <div class="actions" id="cuc-actions">
          <button class="primary" id="cuc-continue" type="button">
            Continue anyway
          </button>

          <button class="secondary" id="cuc-allow" type="button">
            Always allow this site
          </button>
        </div>
      </div>
    `;

    shadow.append(style, panel);

    panel.querySelector("#cuc-domain").textContent = location.hostname;

    const reasonElement = panel.querySelector("#cuc-reason");

    if (isIlDomain) {
      reasonElement.textContent =
        "This website uses the .il country-code domain and has been blocked by your extension.";

      // Remove both buttons for .il domains.
      panel.querySelector("#cuc-actions").remove();
    } else if (match.type === "custom") {
      reasonElement.textContent =
        "This website is on your personal blocked websites list.";
    } else {
      reasonElement.textContent = "This company supports Israel in Genocide.";
    }

    // Continue button for ordinary company/custom matches only.
    if (!isIlDomain) {
      panel.querySelector("#cuc-continue").addEventListener("click", () => {
        continuedForThisDocument = true;
        removeOverlay();
      });

      panel.querySelector("#cuc-allow").addEventListener("click", async () => {
        try {
          const settings = await readSettings();
          const current = matcher.cleanHostname(location.hostname);

          const allow = Array.isArray(settings.allowedDomains)
            ? [...settings.allowedDomains]
            : [];

          if (!matcher.isAllowed(current, allow)) {
            allow.push(current);

            await api.storage.local.set({
              allowedDomains: allow,
            });
          }

          continuedForThisDocument = true;
          removeOverlay();
        } catch (error) {
          console.error("Company URL Checker:", error);
        }
      });
    }

    document.documentElement.appendChild(overlayHost);
  }

  async function checkCurrentPage() {
    if (continuedForThisDocument) return;

    // Always show the warning for .il domains.
    const hostname = location.hostname.toLowerCase().replace(/\.$/, "");

    if (hostname === "il" || hostname.endsWith(".il")) {
      makeOverlay({
        type: "il-domain",
      });
      return;
    }

    try {
      const [settings, companies] = await Promise.all([
        readSettings(),
        loadCompanyData(),
      ]);

      if (
        settings.autoBlock === false ||
        matcher.isAllowed(location.hostname, settings.allowedDomains)
      ) {
        removeOverlay();
        return;
      }

      const match = matcher.findCompanyMatch(
        location.hostname,
        companies,
        settings.customDomains,
      );

      if (match) {
        makeOverlay(match);
      } else {
        removeOverlay();
      }
    } catch (error) {
      console.error("Company URL Checker:", error);
      removeOverlay();
    }
  }

  checkCurrentPage();

  if (api.storage.onChanged) {
    api.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== "local") return;

      if (
        changes.autoBlock ||
        changes.customDomains ||
        changes.allowedDomains
      ) {
        checkCurrentPage();
      }
    });
  }
})();
