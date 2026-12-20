<div align="center">

# Company URL Checker

![Extension Icon](https://github.com/Sohail700/check_company_Extension/assets/84376032/de6348ea-3791-4861-88be-8df002094165)

**Browse with awareness. Review a website before you continue.**

[![Manifest V3](https://img.shields.io/badge/Manifest-V3-1f6f50?style=flat-square)](#technology)
[![License: MIT](https://img.shields.io/badge/License-MIT-c8a45d?style=flat-square)](LICENSE)
[![Firefox Add-ons](https://img.shields.io/badge/Firefox-Add--ons-d46a38?style=flat-square)](https://addons.mozilla.org/en-US/firefox/addon/check-company/)

![Extension in action](https://github.com/user-attachments/assets/1d0c9938-4333-4de2-b27a-a18473496e29)

*A small open-source project for more intentional browsing.*

</div>

---

## Contents

- [About the project](#about-the-project)
- [Features](#features)
- [Installation and usage](#installation-and-usage)
- [How the matching works](#how-the-matching-works)
- [Company data format](#company-data-format)
- [Privacy and permissions](#privacy-and-permissions)
- [Technology](#technology)
- [Contributing](#contributing)
- [License](#license)
- [Support and credits](#support-and-credits)
- [Free Palestine: a call for support](#-free-palestine-a-call-for-support)

## About the project

Company URL Checker is a browser extension that helps you check whether a website matches a curated company-awareness list. It is intended for brand monitoring, ethical consumption, competitor research, and staying informed about the websites you visit.

The extension shows a warning when a site matches the list. You can continue to the website, always allow a domain, or maintain your own personal block list.

> **A note about accuracy:** Being present in a list is not, by itself, proof of a company's position, activity, or responsibility. Listings should be supported by specific, checkable sources and reviewed regularly. Please read the available evidence before drawing conclusions.

## Features

| Feature | Description |
|---|---|
| Automatic website checking | Checks supported HTTP and HTTPS pages against the company list. |
| Automatic blocking | Enabled by default. A matching website displays a full-page warning. |
| Continue anyway | Dismiss the warning for the current page without changing your saved lists. |
| Always allow a website | Save a domain to your personal allow list. |
| Custom block list | Add a URL or domain; it stays saved on this browser and is checked on future visits. |
| Manage your lists | Remove custom blocked domains or remove domains from the allow list in the popup. |
| Legacy list support | Reads the original array of company-name slugs while also supporting explicit domain records. |
| Safer matching | Uses exact domain/subdomain matching for explicit domains and avoids generic labels such as `com`, `org`, `net`, and `co`. |
| Privacy-conscious storage | Personal lists and settings are stored locally using the browser's extension storage. |
| Retro geometric interface | Deep green, parchment and brass-inspired colours with a subtle geometric visual style. |

## Installation and usage

### Before installing the updated version

1. Back up your current project folder.
2. Copy the updated files from this version into the root of your existing repository.
3. **Keep your existing `icons/` folder and image files.** The updated popup still uses your original `icons/palestine.png` logo and the existing 16/48/128px browser icons. This update includes a `companies.json` generated from the 471 entries you supplied.
4. Confirm that these files exist:
   - `icons/palestine.png`
   - `icons/icon16.png`
   - `icons/icon48.png`
   - `icons/icon128.png`
   - `companies.json` (included in this update)

The supplied 471-entry list is included in `companies.json` as legacy company-name slugs. `companies.example.json` is a template for adding reviewed records with exact domains and evidence; do not replace the supplied list with the example file.

### Chrome / Chromium browsers

1. Open `chrome://extensions` (or the equivalent extensions page in your browser).
2. Turn on **Developer mode**.
3. Select **Load unpacked**.
4. Choose the updated project folder containing `manifest.json`.
5. Pin Company URL Checker to the toolbar for easier access.

When updating an already loaded unpacked extension, use **Reload** on its extension card.

### Firefox

The previous published version is available from [Firefox Browser Add-ons](https://addons.mozilla.org/en-US/firefox/addon/check-company/). The Manifest V3 source in this repository needs to be tested and submitted as an updated add-on before the store listing contains these new features.

For local testing:

1. Open `about:debugging` in Firefox.
2. Choose **This Firefox**.
3. Select **Load Temporary Add-on…**.
4. Choose the project's `manifest.json` file.

Temporary add-ons are removed when Firefox restarts. Submit a tested build to AMO for normal installation and updates.

### Using the extension

- Visit a website and open the extension popup to see its status.
- Automatic blocking is **on by default**.
- When a listed website opens, choose **Continue anyway** to view it once, or **Always allow this site** to add it to your allow list.
- To add another website, enter its domain or URL under **Your blocked websites** and select **Add site**.
- Your custom domains remain saved on this browser until you remove them or clear the extension's data.
- Turn off **Automatic blocking** at any time. The popup will still show matching information when opened.

## How the matching works

The extension supports two data styles:

1. **Explicit domains** — recommended. A record can contain domains such as `example.com` and `example.co.uk`. The extension matches the exact domain and its subdomains, but not lookalike domains such as `notexample.com`.
2. **Legacy company slugs** — the original list contains values such as `starbucks` and `toyota`. For compatibility, the extension compares these with the registrable domain label. Common multi-part suffixes such as `co.uk` and `co.in` are handled. Generic suffix-like values such as `com`, `org`, `net`, and `co` are ignored.

Legacy slug matching is necessarily less precise than a verified list of official domains. Some brands use different domains by country, some companies own multiple brands, and a company name may not match its website domain. Common words and short names can also be ambiguous. For best results, gradually migrate important entries to exact official domains and add source links before treating a match as conclusive.

## Company data format

The included `companies.json` contains the 471 unique company-name entries from the list supplied for this update. These are name slugs, not verified official domains. The matcher compares a slug with the registrable domain label and ignores generic values such as `any`, `co`, `com`, `net`, and `org`. It does not guess domains or claim that an entry is independently verified.

For new or reviewed records, use the structured format shown in [`companies.example.json`](companies.example.json):

```json
{
  "companies": [
    {
      "id": "example-company",
      "name": "Example Company",
      "domains": ["example.com", "example.co.uk"],
      "reason": "A concise explanation of why this entry is included.",
      "sources": ["https://example.org/source"],
      "lastVerified": "2026-12-20"
    }
  ]
}
```

Use official domains where possible. Keep the reason factual and specific, link to reliable supporting material, and update `lastVerified` when you review a record. Do not add a company based only on an unverified social-media post or an ambiguous name match.

## Privacy and permissions

- Custom blocked domains, allowed domains, and the automatic-blocking preference are stored locally using `storage.local`.
- The extension does not need an account or a remote service for these features.
- To automatically check every page, the extension must be allowed to run on HTTP and HTTPS websites. The browser therefore asks for broad website access. This is required for the automatic-blocking feature; users who do not want this access can disable or uninstall the extension.
- The extension fails open if its company data cannot be loaded. A data error should not make unrelated websites unusable.

## Technology

- JavaScript
- HTML and CSS
- Chrome Extensions Manifest V3 / WebExtensions APIs
- Browser extension local storage
- Node.js built-in test runner for domain-matching tests

Run the tests from the project folder with:

```bash
npm test
```

No build step or third-party runtime library is required for the source files in this version. The current company-name list was supplied by the project owner; it has not been independently fact-checked or mapped to official domains.

## Contributing

Contributions are welcome. If you find a bug, have a feature request, or can provide reliable sources for a company record, please [open an issue](https://github.com/Sohail700/Firefox_Extension/issues) or submit a pull request.

Before contributing company information, please:

- Provide the exact official domain(s), not just a company name.
- Include reliable, publicly accessible source links.
- Explain the specific connection relevant to the listing.
- Include the date the information was checked.
- Avoid duplicate, outdated, misleading, or unsupported entries.

## License

This project is licensed under the [MIT License](LICENSE).

## Support and credits

- For support or inquiries, contact [sohail.khan196in@gmail.com](mailto:sohail.khan196in@gmail.com).
- Original icon artwork credited to [Freepik](https://www.freepik.com) via [Flaticon](https://www.flaticon.com).

---

# 🇵🇸 Free Palestine: A Call for Support

Let us raise our voices for justice and peace. Gaza is in urgent need of humanitarian aid, and your donation can bring relief to people affected by the crisis.

Together, we can make a difference for the people of Palestine. Stand with Gaza and help bring relief during these difficult times.

### How you can help

If you would like to support the people of Gaza, here are organizations providing humanitarian aid, medical support, and other assistance. Please visit each organization's website to review its current programmes and donation information.

1. **[UNRWA — United Nations Relief and Works Agency](https://www.unrwa.org/)** — Providing emergency aid, healthcare, education, and services for Palestine refugees.
2. **[Palestine Children's Relief Fund (PCRF)](https://www.pcrf.net/)** — Supporting medical care and humanitarian assistance for children.
3. **[Medical Aid for Palestinians (MAP)](https://www.map.org.uk/)** — Providing medical and humanitarian assistance to Palestinians.
4. **[Islamic Relief Worldwide](https://www.islamic-relief.org/)** — Delivering humanitarian relief and support to people affected by crises.
5. **[The Palestinian Red Crescent Society (PRCS)](https://www.palestinercs.org/)** — Providing health services, emergency response, and humanitarian assistance.
6. **[Gaza Health Fund](https://www.gazahealthfund.com/)** — Supporting healthcare needs in Gaza.

<div align="center">

![Historic Map of Palestine](https://github.com/user-attachments/assets/fe9d6afb-21a7-4dbf-ad05-064aac690899)

</div>

---

<div align="center">

**For justice, awareness, and a more thoughtful web.**

</div>
