/**
 * BEINTOX website → Google Sheet
 *
 * Saves every contact-form enquiry and newsletter sign-up as a new row.
 *
 * Setup (once, about 3 minutes):
 *  1. Create a Google Sheet (e.g. "BEINTOX Website Leads").
 *  2. In the sheet: Extensions → Apps Script. Delete the sample code, paste this whole file, Save.
 *  3. Deploy → New deployment → type "Web app".
 *       Execute as: Me        Who has access: Anyone
 *     Click Deploy, approve the permissions, and copy the Web app URL (ends in /exec).
 *  4. Paste that URL into SHEET_URL at the top of the forms section in assets/js/site.js.
 *
 * Tabs "Enquiries" and "Subscribers" are created automatically on the first submission.
 * If you edit this script later: Deploy → Manage deployments → Edit → Version: New version → Deploy
 * (the URL stays the same).
 */

const TABS = {
  enquiry: {
    name: "Enquiries",
    headers: ["Date", "Name", "Business", "Phone / email", "Services", "Timeline", "Message", "Sent via", "Page"],
    row: (p) => [p.name, p.business, p.contact, p.services, p.timeline, p.message, p.via, p.page],
  },
  newsletter: {
    name: "Subscribers",
    headers: ["Date", "Email", "Page"],
    row: (p) => [p.email, p.page],
  },
};

function doPost(e) {
  const p = (e && e.parameter) || {};
  if (p.website) return json({ ok: true }); // honeypot field: bots fill it, people never see it

  const tab = TABS[p.form];
  if (!tab) return json({ ok: false, error: "unknown form" });

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const book = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = book.getSheetByName(tab.name) || book.insertSheet(tab.name);
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(tab.headers);
      sheet.getRange(1, 1, 1, tab.headers.length).setFontWeight("bold");
      sheet.setFrozenRows(1);
    }
    sheet.appendRow([new Date()].concat(tab.row(p).map(clean)));
  } finally {
    lock.releaseLock();
  }
  return json({ ok: true });
}

// Trim, cap length, and stop text like "=SUM(...)" being run as a spreadsheet formula.
function clean(value) {
  const text = String(value == null ? "" : value).trim().slice(0, 5000);
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function json(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}
