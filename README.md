# LeetCode Company Insights

A Manifest V3 Chrome extension that shows company interview frequency on LeetCode problem pages and lets you search problems by title or company from the toolbar popup.

## Features

- Shows the three highest-frequency companies and their frequencies beside each problem title; click **+N more** to see the complete company list in the side panel.
- The popup previews five search results; open the side panel to browse every match.
- Includes difficulty and topics in the local problem index; problem links open directly on LeetCode.
- Supports LeetCode problem pages on `leetcode.com` and `leetcode.cn`.
- Keeps the problem index local. Company icons use bundled assets where available and Google's favicon service for other companies.

## Data source and updates

The problem-to-company index is generated from the `5. All.csv` files in [liquidslr/leetcode-company-wise-problems](https://github.com/liquidslr/leetcode-company-wise-problems). The source repository describes its lists as updated on June 1, 2025.

To refresh the bundled data, run:

```sh
node scripts/build-company-data.js
```

The script downloads the source repository's current `main` branch and writes `data/company-problems.json`.

Company names are mapped to likely company websites before requesting `https://www.google.com/s2/favicons?domain=<domain>&sz=32`. Unknown names use a `.com` domain guess; if no icon is available, the UI shows company initials. Google may serve the favicon from `gstatic.com`.

## Load in Chrome

1. Run the data update command above if `data/company-problems.json` is missing or needs refreshing.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Click **Load unpacked** and select this project folder.
