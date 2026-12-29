const EXTRACTION_STATUS_KEYS = {
  'PDF text and page-one screenshot checked': 'pdfTextAndScreenshot',
  'Official PDF text and page-one screenshot checked': 'officialPdfTextAndScreenshot',
  'PDF text checked; page-one screenshot retrieval failed': 'pdfTextScreenshotFailed',
  'PDF text checked; screenshot unavailable': 'pdfTextScreenshotUnavailable',
  'Official PDF text checked; screenshot unavailable': 'officialPdfTextScreenshotUnavailable',
  'PDF table text and screenshot checked': 'pdfTableAndScreenshot',
  'financial extraction pending': 'extractionPending',
}

const ID_STATUS_KEYS = {
  'index/search identified; verify individual page before release': 'indexSearchIdentified',
  'PDF title/date/document ID matched; party from official index': 'pdfTitleMatched',
  'official index link and destination page checked': 'officialIndexChecked',
  'official index link target; page retrieval unavailable at first attempt': 'officialIndexUnavailable',
  'Official PBO page and PDF document identity checked': 'officialPageAndPdfChecked',
  'Official party landing page, PDF identity and publication date checked': 'officialPartyLandingChecked',
}

export function extractionStatusKey(status) {
  return EXTRACTION_STATUS_KEYS[status] || null
}

export function idStatusKey(status) {
  return ID_STATUS_KEYS[status] || null
}

export function validPdfUrl(url) {
  return typeof url === 'string' && /^https:\/\/[^\s]+$/i.test(url)
}
