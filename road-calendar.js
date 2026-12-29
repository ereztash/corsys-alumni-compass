/* Calendar files, written in the browser and downloaded only on a press. Nothing here is sent anywhere. */
export function calendarFile({ at, summary, alarm = summary, text, link, now }) {
  const two = (n) => String(n).padStart(2, "0");
  const local = (x) => x.getFullYear() + two(x.getMonth() + 1) + two(x.getDate()) + "T" + two(x.getHours()) + two(x.getMinutes()) + "00";
  const esc = (x) => x.replace(/\r/g, "").replace(/[\\,;]/g, "\\$&").replace(/\n/g, "\\n");
  const fold = (l) => { let out = "", n = 0; for (const ch of l) { const b = new TextEncoder().encode(ch).length; if (n + b > 73) { out += "\r\n "; n = 1; } out += ch; n += b; } return out; };
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//COR-SYS//compass//HE", "BEGIN:VEVENT", "UID:" + now.getTime() + "@compass",
    "DTSTAMP:" + now.toISOString().replace(/[-:]|\.\d+/g, ""), "DTSTART:" + local(at), "DTEND:" + local(new Date(at.getTime() + 600000)),
    "SUMMARY:" + esc(summary), "DESCRIPTION:" + esc(text) + link, "URL:" + link, "BEGIN:VALARM", "ACTION:DISPLAY",
    "DESCRIPTION:" + esc(alarm), "TRIGGER:PT0M", "END:VALARM", "END:VEVENT", "END:VCALENDAR", ""].map(fold).join("\r\n");
}
/** The time set for sending, only while it is still ahead. */
export function plannedAt(day, time, now = new Date()) {
  const d = /^\d{4}-\d\d-\d\d$/.test(day) && /^\d\d:\d\d/.test(time) ? new Date(day + "T" + time) : null;
  return d && d > now ? d : null;
}
/** The entry says what the person decided to do and holds the message itself. */
export function sendFile({ at, person, message, wa, back, now = new Date() }) {
  const who = person.trim();
  return calendarFile({ at, now, summary: "לכתוב" + (who ? (/^[א-ת]/.test(who) ? " ל" : " ל-") + who : " את ההודעה"), text: message + "\n\n" + (wa ? "לפתוח את ההודעה בוואטסאפ:" : "לחזור למצפן:") + "\n", link: wa || back });
}
/** Two days later, at ten in the morning. Nobody is asked about work on a Saturday, so that one moves to Sunday. */
export function askDay(from) {
  const at = new Date(from.getFullYear(), from.getMonth(), from.getDate() + 2, 10), moved = at.getDay() === 6;
  if (moved) at.setDate(at.getDate() + 1);
  return { at, moved };
}
/** Counted from now, or from the time set for sending. It says who was written to, about what, and what they were asked. */
export function askFile({ from, person = "", offer = "", question = "", back, now = new Date() }) {
  const who = person.trim(), about = offer.trim() ? " על «" + offer.trim() + "»" : " על ההודעה ששלחתי";
  return calendarFile({ at: askDay(from).at, now, summary: (who ? "מה התשובה של " + who : "מה ענו לי") + about + "?", text: (question ? "השאלה ששלחתם: " + question + "\n\n" : "") + "פותחים את הקישור, מסמנים מה ענו, ורואים מה הצעד הבא.\nהקישור ארוך כי מה שכתבתם שמור בתוכו, ולא אצלנו.\n\n", link: back });
}
