# LeetCode Company Insights

A Manifest V3 Chrome extension that shows company interview frequency on LeetCode problem pages and lets you search problems by title or company from the toolbar popup.

## Features

- Shows company tags and each company's reported frequency next to the problem title.
- Includes difficulty and topics in the local problem index; the popup shows difficulty and links directly to problems.
- Supports LeetCode problem pages on `leetcode.com` and `leetcode.cn`.
- Keeps the index local, so browsing problem pages does not make network requests.

## Data source and updates

The problem-to-company index is generated from the `5. All.csv` files in [liquidslr/leetcode-company-wise-problems](https://github.com/liquidslr/leetcode-company-wise-problems). The source repository describes its lists as updated on June 1, 2025.

To refresh the bundled data, run:

```sh
node scripts/build-company-data.js
```

The script downloads the source repository's current `main` branch and writes `data/company-problems.json`.

## Load in Chrome

1. Run the data update command above if `data/company-problems.json` is missing or needs refreshing.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Click **Load unpacked** and select this project folder.
