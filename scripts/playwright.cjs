const fs = require('node:fs')
const playwright = require('playwright')

// Prefer an explicitly configured browser. When the Playwright-managed browser
// is unavailable, fall back to a system Chrome/Chromium installation so the
// test suite can still run on developer machines and CI images.
const candidates = [
  process.env.CHROMIUM_PATH,
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
  process.platform === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : null,
  process.platform === 'win32' ? 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe' : null,
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser'
].filter(Boolean)
const executablePath = candidates.find(candidate => fs.existsSync(candidate))
const launch = playwright.chromium.launch.bind(playwright.chromium)
playwright.chromium.launch = (options = {}) => launch({
  ...(executablePath ? {executablePath} : {}),
  ...options
})

module.exports = playwright
