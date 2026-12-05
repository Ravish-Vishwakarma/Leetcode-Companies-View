<p align="center">
  <img src="icons/icon.png" alt="LeetCode Company Insights extension icon" width="96">
</p>

<h1 align="center">LeetCode Company View</h1>

<p align="center">
  <img src="https://img.shields.io/badge/Chrome-141%2B-4285F4?logo=googlechrome&logoColor=white" alt="Requires Chrome 141 or newer">
  <img src="https://img.shields.io/badge/Manifest-V3-34A853" alt="Manifest V3 extension">
</p>

A Chrome extension that shows company interview data on LeetCode problems.

## Screenshots

### Company badges

<p align="center">
  <img src="https://github.com/user-attachments/assets/51f06f5e-b5e6-4117-b830-a6348f258776" alt="Company interview badges beside a LeetCode problem title" width="790">
</p>

### All companies

<p align="center">
  <img src="https://github.com/user-attachments/assets/a06d9df0-05e7-43df-8989-1c522760b53e" alt="Side panel showing all companies for a problem" width="300">
</p>

### Problem Explorer

<p align="center">
  <img src="https://github.com/user-attachments/assets/1cb3d099-2e7e-4c5b-94ad-012359086239" alt="Problem Explorer with company, difficulty, and topic filters" width="900">
</p>

## Install

[Step by step blog to install the extension](https://ravishvishwa.medium.com/how-to-get-companies-listing-in-leetcode-for-free-196e9c56c292)

Requires **Chrome 141 or newer**.

1. [Download the repository as a ZIP](https://github.com/Ravish-Vishwakarma/Leetcode-Companies-View/archive/refs/heads/main.zip) and extract it, or clone the repository.
2. Open `chrome://extensions` in Chrome and turn on **Developer mode**.
3. Select **Load unpacked** and choose the extracted project folder containing `manifest.json`.
4. Open the extension from the Chrome toolbar.

The extension includes a bundled dataset. To refresh it, open **Settings** from the popup and select **Update data**. The first update asks for GitHub access. Settings also lets you switch between light and dark themes.

Company data is sourced from [liquidslr/leetcode-company-wise-problems](https://github.com/liquidslr/leetcode-company-wise-problems).
