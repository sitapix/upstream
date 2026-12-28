// Modified by the Upstream project from Hackertab (Apache-2.0).
chrome.action.onClicked.addListener(() => {
  chrome.tabs.create({ url: chrome.runtime.getURL('index.html'), active: true })
})
