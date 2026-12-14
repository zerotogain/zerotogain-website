/**
 * Zero To Gain Education — website reviews (Google Sheet + Apps Script)
 *
 * What it does
 *  - A visitor submits a review on the website  ->  a new row is added to this Sheet
 *    and an email is sent to NOTIFY_EMAIL with all the details.
 *  - Tick the "Approved" checkbox on a row  ->  that review appears on the website.
 *    Untick it (or delete the row) to hide it again.
 *  - Phone numbers are stored here only. They are never sent to the website.
 *
 * Setup (one time)
 *  1. Create a new Google Sheet, e.g. "ZTG Website Reviews".
 *  2. Extensions > Apps Script. Delete everything there, paste this whole file, Save.
 *  3. Choose the function "setup" at the top and press Run. Allow the permissions.
 *  4. Deploy > New deployment > type: Web app
 *       Execute as: Me      Who has access: Anyone
 *     Press Deploy and copy the Web app URL (ends with /exec).
 *  5. Put that URL in js/main.js  (REVIEWS_API = '...').
 */

var NOTIFY_EMAIL = 'ztgeducation@gmail.com';
var SHEET_NAME = 'Reviews';
var HEADERS = ['Date', 'Name', 'Phone', 'Rating', 'Review', 'Quiz score', 'Language', 'Approved'];
var MAX_SHOWN = 40;

function setup() {
  var sh = sheet_();
  sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
  sh.setFrozenRows(1);
  sh.setColumnWidth(5, 420);
  sh.getRange('E:E').setWrap(true);
  sh.getRange(2, 8, sh.getMaxRows() - 1, 1).insertCheckboxes();
}

function sheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function clean_(v, max) {
  return String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max);
}

/* Website -> list of approved reviews */
function doGet() {
  var sh = sheet_();
  var last = sh.getLastRow();
  if (last < 2) return json_({ ok: true, reviews: [] });
  var rows = sh.getRange(2, 1, last - 1, HEADERS.length).getValues();
  var out = [];
  for (var i = rows.length - 1; i >= 0 && out.length < MAX_SHOWN; i--) {
    var r = rows[i];
    if (r[7] !== true) continue;
    var d = r[0] instanceof Date ? Utilities.formatDate(r[0], 'Asia/Dhaka', 'yyyy-MM-dd') : '';
    out.push({ name: clean_(r[1], 60), rating: Math.min(5, Math.max(1, Number(r[3]) || 5)), text: clean_(r[4], 1500), date: d });
  }
  return json_({ ok: true, reviews: out });
}

/* Website -> new review */
function doPost(e) {
  try {
    var data = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (data._honey) return json_({ ok: true }); // bot

    // simple flood protection: at most 30 reviews per hour
    var cache = CacheService.getScriptCache();
    var n = Number(cache.get('count') || 0);
    if (n >= 30) return json_({ ok: false, error: 'busy' });
    cache.put('count', String(n + 1), 3600);

    var name = clean_(data.Name, 60);
    var phone = clean_(data.Phone, 30);
    var text = clean_(data.Review, 1500);
    var rating = Math.min(5, Math.max(1, Number(data.Rating) || 5));
    var score = clean_(data['Quiz score'], 40);
    var lang = clean_(data.Language, 5);
    if (!phone) phone = '-'; // phone is optional
    if (!name || !text) return json_({ ok: false, error: 'missing' });

    var lock = LockService.getScriptLock();
    lock.waitLock(10000);
    var sh = sheet_();
    // a leading ' keeps Sheets from treating the text as a formula
    var safe = function (s) { return /^[=+\-@]/.test(s) ? "'" + s : s; };
    sh.appendRow([new Date(), safe(name), "'" + phone, rating, safe(text), safe(score), lang, false]);
    sh.getRange(sh.getLastRow(), 8).insertCheckboxes();
    lock.releaseLock();

    var stars = new Array(rating + 1).join('★') + new Array(6 - rating).join('☆');
    MailApp.sendEmail({
      to: NOTIFY_EMAIL,
      subject: '⭐ New website review — ' + name + ' (' + rating + '/5)',
      body: 'Name: ' + name + '\nPhone: ' + phone + '\nRating: ' + stars + ' (' + rating + '/5)\nQuiz score: ' + (score || '-') +
        '\nLanguage: ' + lang + '\n\nReview:\n' + text +
        '\n\nTo show it on the website, open the Sheet and tick "Approved":\n' + SpreadsheetApp.getActiveSpreadsheet().getUrl()
    });
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: 'server' });
  }
}
