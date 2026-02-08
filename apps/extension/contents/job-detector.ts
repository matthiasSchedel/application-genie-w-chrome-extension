import type { PlasmoCSConfig } from "plasmo"

import { detectJobPage } from "~lib/detector"
import { extractJobText } from "~lib/extractor"

export const config: PlasmoCSConfig = {
  matches: ["<all_urls>"],
  run_at: "document_idle"
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === "DETECT_AND_EXTRACT") {
    const isJobPage = detectJobPage(window.location.href, document)
    const extractedText = extractJobText(document)

    sendResponse({
      isJobPage,
      extractedText,
      pageTitle: document.title,
      url: window.location.href
    })
  }

  // Return true to keep the message channel open for async response
  return true
})
