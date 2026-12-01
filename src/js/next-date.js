// Works out the next occurrence of a recurring event from its free-text
// `recurrence` (plus the event's `date`, used as an anchor), so listings don't
// keep showing a "next" date that has already passed.
//
// Shared by the build (required from eleventy.config.js) and the browser
// (loaded on every page, re-computes "next: ..." against the visitor's today,
// because the site is only rebuilt when something is merged).
//
// Understood patterns (case-insensitive, an optional trailing "(...)" note or
// ", starting ..." is ignored):
//   Every Thursday · Weekly on Thursdays · Every week (weekday taken from `date`)
//   Every other Wednesday                              (fortnightly, needs `date`)
//   First Friday of every month · Every last Thursday of the month
//   2nd and 4th Friday of the month · 1st and 3rd Thursday of every month
// Anything else ("Monthly — check Instagram", lists of dates, ...) is left alone:
// its `date` is shown while it's upcoming and hidden once it has passed.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.OpenDecksNextDate = factory();
})(typeof self !== "undefined" ? self : this, function () {
  var DAYS = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
  var ORD = { first: 1, "1st": 1, second: 2, "2nd": 2, third: 3, "3rd": 3, fourth: 4, "4th": 4, last: -1 };
  var DOW = "(sun|mon|tue|wed|thu|fri|sat)[a-z]*?";
  var ORDS = "(first|1st|second|2nd|third|3rd|fourth|4th|last)";
  var TAIL = "(?:,? starting [^()]*)?(?: ?\\(.*\\))?$";
  var RE_MONTHLY = new RegExp("^(?:every )?" + ORDS + "(?: and " + ORDS + ")? " + DOW + "s? of (?:every|the|each) month" + TAIL);
  // "every second Sunday" is NOT here: in practice it means fortnightly as often as
  // "2nd Sunday of the month" (Atlanta Eagle), so it is left as free text.
  var RE_FORTNIGHT = new RegExp("^every other " + DOW + "s?" + TAIL);
  var RE_WEEKLY = new RegExp("^(?:every|each|weekly on) " + DOW + "s?" + TAIL);
  var RE_EVERY_WEEK = new RegExp("^(?:every week|weekly)(?: ?\\(.*\\))?$");
  var DAY_MS = 86400000;
  var WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  function parseRule(text) {
    var t = String(text || "").trim().toLowerCase().replace(/\s+/g, " ");
    var m;
    if ((m = RE_MONTHLY.exec(t))) {
      var nths = [ORD[m[1]]];
      if (m[2]) nths.push(ORD[m[2]]);
      return { type: "monthly", dow: DAYS[m[3]], nths: nths };
    }
    if ((m = RE_FORTNIGHT.exec(t))) return { type: "weekly", dow: DAYS[m[1]], every: 2 };
    if ((m = RE_WEEKLY.exec(t))) return { type: "weekly", dow: DAYS[m[1]], every: 1 };
    if (RE_EVERY_WEEK.test(t)) return { type: "weekly", dow: null, every: 1 };
    return null;
  }

  // ISO "YYYY-MM-DD" <-> UTC-midnight day numbers (no time zone or DST drift).
  function toDay(iso) {
    var p = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
    return p ? Date.UTC(+p[1], +p[2] - 1, +p[3]) / DAY_MS : null;
  }
  function toIso(day) {
    return new Date(day * DAY_MS).toISOString().slice(0, 10);
  }
  function dow(day) {
    return new Date(day * DAY_MS).getUTCDay();
  }

  function nthWeekday(year, month, wd, n) {
    if (n > 0) {
      var first = Date.UTC(year, month, 1) / DAY_MS;
      var d = first + ((wd - dow(first) + 7) % 7) + (n - 1) * 7;
      return new Date(d * DAY_MS).getUTCMonth() === month ? d : null;
    }
    var last = Date.UTC(year, month + 1, 0) / DAY_MS;
    return last - ((dow(last) - wd + 7) % 7);
  }

  // -> ISO date of the next occurrence on/after `todayIso`, or null if unknown.
  function nextOccurrence(recurrence, anchorIso, todayIso) {
    var today = toDay(todayIso);
    var anchor = toDay(anchorIso);
    if (today === null) return null;
    if (anchor !== null && anchor >= today) return toIso(anchor); // explicit upcoming date wins
    var rule = parseRule(recurrence);
    if (!rule) return null;
    if (rule.type === "weekly") {
      var wd = rule.dow !== null ? rule.dow : anchor !== null ? dow(anchor) : null;
      if (wd === null) return null;
      if (rule.every === 2) {
        if (anchor === null || dow(anchor) !== wd) return null; // fortnightly needs a real past occurrence
        return toIso(anchor + Math.ceil((today - anchor) / 14) * 14);
      }
      return toIso(today + ((wd - dow(today) + 7) % 7));
    }
    var dt = new Date(today * DAY_MS);
    for (var i = 0; i < 3; i++) {
      var y = dt.getUTCFullYear(), mo = dt.getUTCMonth() + i;
      y += Math.floor(mo / 12); mo %= 12;
      var hits = rule.nths
        .map(function (n) { return nthWeekday(y, mo, rule.dow, n); })
        .filter(function (d) { return d !== null && d >= today; })
        .sort(function (a, b) { return a - b; });
      if (hits.length) return toIso(hits[0]);
    }
    return null;
  }

  // Same format as the site's eventDate filter: "Thu 3 Dec 2026".
  function format(iso) {
    var d = toDay(iso);
    if (d === null) return "";
    var x = new Date(d * DAY_MS);
    return WD[x.getUTCDay()] + " " + x.getUTCDate() + " " + MON[x.getUTCMonth()] + " " + x.getUTCFullYear();
  }

  function localToday() {
    var n = new Date();
    return n.getFullYear() + "-" + ("0" + (n.getMonth() + 1)).slice(-2) + "-" + ("0" + n.getDate()).slice(-2);
  }

  // Browser: refresh every "next: ..." on the page against the visitor's today.
  if (typeof document !== "undefined") {
    var run = function () {
      var els = document.querySelectorAll("[data-next-recurrence]");
      var today = localToday();
      for (var i = 0; i < els.length; i++) {
        var el = els[i];
        var next = nextOccurrence(el.getAttribute("data-next-recurrence"), el.getAttribute("data-next-anchor"), today);
        var out = el.querySelector(".next-date-value");
        if (next && out) {
          out.textContent = format(next);
          el.hidden = false;
        } else {
          el.hidden = true;
        }
      }
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run);
    else run();
  }

  return { parseRule: parseRule, nextOccurrence: nextOccurrence, format: format };
});
