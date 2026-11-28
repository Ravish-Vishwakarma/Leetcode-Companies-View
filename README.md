# LeetCode Company Insights

A Manifest V3 Chrome extension that shows company interview frequency on LeetCode problem pages and provides a searchable problem explorer.

## Features

- Shows the three highest-frequency companies and their frequencies beside each problem title; click **+N more** to see the complete company list in the side panel.
- On a LeetCode problem, the popup can open that problem's company list in the side panel; elsewhere, it launches the Problem Explorer.
- The explorer opens in its own tab and closes the side panel rather than replacing its view.
- Filter the explorer by company, difficulty, and topic, or search by problem and company name.
- Open **Settings** from the popup to refresh company data from GitHub and choose a light or dark theme.
- Includes difficulty and topics in the local problem index; problem links open directly on LeetCode.
- Supports LeetCode problem pages on `leetcode.com` and `leetcode.cn`.
- Keeps the problem index local after it is loaded. Company icons use bundled assets where available and Google's favicon service for other companies.

## Data source and updates

The problem-to-company index is generated from the `5. All.csv` files in [liquidslr/leetcode-company-wise-problems](https://github.com/liquidslr/leetcode-company-wise-problems). The source repository describes its lists as updated on June 1, 2025.

To refresh the bundled data before packaging, run:

```sh
node scripts/build-company-data.js
```

The script downloads the source repository's current `main` branch and writes `data/company-problems.json`. Installed users can refresh the data from the extension's Settings page; the first refresh requests optional GitHub access, and the downloaded index is stored locally while the bundled data remains as a fallback.

Company names are mapped to likely company websites before requesting `https://www.google.com/s2/favicons?domain=<domain>&sz=32`. Unknown names use a `.com` domain guess; if no icon is available, the UI shows company initials. Google may serve the favicon from `gstatic.com`.

## Load in Chrome

Chrome 141 or newer is required for the extension to close its side panel when opening the explorer.

1. Optionally run the data update command above if `data/company-problems.json` is missing or needs refreshing before installation.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Click **Load unpacked** and select this project folder.
