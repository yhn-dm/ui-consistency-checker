# UI Consistency Checker

A Chrome extension (Manifest V3) that **spots style inconsistencies** on a page: similar elements (buttons, inputs, headings, etc.) that differ in color, size, or spacing. You get a list of issues, an optional overlay on the page, and export to JSON or CSV.

## Load the extension

1. Open `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked** and select the `ui-consistency-checker` folder

## How to use

1. Open any normal web page (not a protected URL like `chrome://`).
2. Click the extension icon to open the popup.
3. **Run scan** — A list of inconsistencies appears (or “No inconsistencies detected”).
4. **Show on page** — Highlights the affected elements with an orange outline.
5. **Export JSON** / **Export CSV** — Download the report.

All processing is done locally; no data is sent to a server. Only computed styles are read, not page content. For Chrome Web Store compliance details, see the compliance and verification guides in this project.

## Project structure

```
ui-consistency-checker/
├── manifest.json
├── service-worker.js
├── content/
│   ├── content.js
│   ├── scanner.js
│   ├── compare.js
│   └── overlay.css
├── popup/
│   ├── index.html
│   ├── popup.js
│   └── popup.css
└── shared/
    ├── constants.js
    └── thresholds.js
```
