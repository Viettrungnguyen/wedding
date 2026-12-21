const RSVP_HEADERS = [
  'Thời gian gửi (GMT+7)', 'Mã phản hồi', 'Họ và tên', 'Số điện thoại',
  'Khách mời của', 'Tham dự', 'Số khách', 'Sự kiện', 'Lời chúc',
];

// Run once in the editor opened from Extensions → Apps Script in Google Sheets.
function setupRsvp() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  if (!spreadsheet) throw new Error('Mở Apps Script từ Google Sheet nhận RSVP.');
  const sheet = spreadsheet.getSheetByName('RSVP') || spreadsheet.insertSheet('RSVP');
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, RSVP_HEADERS.length).setValues([RSVP_HEADERS]).setFontWeight('bold');
    sheet.setFrozenRows(1);
  } else if (!sheet.getRange(1, 1, 1, RSVP_HEADERS.length).getDisplayValues()[0]
    .every((header, index) => header === RSVP_HEADERS[index])) {
    throw new Error('Tab RSVP cần có 9 tiêu đề đúng thứ tự như trong file mẫu.');
  }

  const properties = PropertiesService.getScriptProperties();
  properties.setProperty('RSVP_SPREADSHEET_ID', spreadsheet.getId());
  if (!properties.getProperty('RSVP_SECRET')) {
    properties.setProperty('RSVP_SECRET', Utilities.getUuid() + Utilities.getUuid());
  }
}

function doPost(e) {
  try {
    const contents = e && e.postData && e.postData.contents;
    if (typeof contents !== 'string' || contents.length > 12000) return json_({ ok: false });
    const { secret, row } = JSON.parse(contents);
    const properties = PropertiesService.getScriptProperties();
    const expectedSecret = properties.getProperty('RSVP_SECRET');
    if (!expectedSecret || secret !== expectedSecret || !Array.isArray(row) ||
        row.length !== RSVP_HEADERS.length || !row.every((value, index) => index === 6
          ? value === '4+' || (Number.isInteger(value) && value >= 0 && value <= 3)
          : typeof value === 'string') ||
        !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(row[1])) {
      return json_({ ok: false });
    }

    const lock = LockService.getScriptLock();
    if (!lock.tryLock(2000)) return json_({ ok: false });
    try {
      const spreadsheet = SpreadsheetApp.openById(properties.getProperty('RSVP_SPREADSHEET_ID'));
      const sheet = spreadsheet.getSheetByName('RSVP');
      const lastRow = sheet.getLastRow();
      if (lastRow < 1) return json_({ ok: false });
      const previous = lastRow > 1
        ? sheet.getRange(2, 2, lastRow - 1, 1).createTextFinder(row[1]).matchEntireCell(true).findNext()
        : null;
      if (previous) {
        const saved = sheet.getRange(previous.getRow(), 3, 1, row.length - 2).getDisplayValues()[0];
        return json_({ ok: saved.every((value, index) => value === String(row[index + 2])), requestId: row[1] });
      }

      // Escape text so Sheets preserves phone zeros and does not evaluate formulas.
      const values = row.map(value => typeof value === 'string' && value ? "'" + value : value);
      sheet.getRange(lastRow + 1, 1, 1, row.length).setValues([values]);
      SpreadsheetApp.flush();
      return json_({ ok: true, requestId: row[1] });
    } finally {
      lock.releaseLock();
    }
  } catch (error) {
    return json_({ ok: false });
  }
}

function json_(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}
