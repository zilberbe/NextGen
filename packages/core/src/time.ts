// Time helpers. Placeholder for the streak and queue rules in M4 and M5: it answers only "which
// calendar date is this instant in that time zone". When a study day starts and which time zone
// counts are product rules still to be decided, so they do not live here.

/** A calendar date as "YYYY-MM-DD", for example "2026-03-27". */
export type CalendarDate = `${number}-${number}-${number}`;

// Creating an Intl.DateTimeFormat is slow, and the daily queue may call this for thousands of
// cards, so one formatter per time zone is kept.
const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(timeZone: string): Intl.DateTimeFormat {
  let formatter = formatters.get(timeZone);
  if (formatter === undefined) {
    // A fixed locale, calendar and digits, so the parts do not depend on the device's language
    // (Hebrew settings must not change the result).
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      calendar: "gregory",
      numberingSystem: "latn",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    formatters.set(timeZone, formatter);
  }
  return formatter;
}

/**
 * The calendar date of `instant` in `timeZone` (an IANA name such as "Asia/Jerusalem").
 * Uses the time zone's rules, including daylight saving time, and never the device's own zone.
 *
 * @throws RangeError if `timeZone` is not a valid IANA time zone or `instant` is an invalid Date.
 */
export function calendarDate(instant: Date, timeZone: string): CalendarDate {
  if (Number.isNaN(instant.getTime())) {
    throw new RangeError("calendarDate: invalid Date");
  }
  const parts = formatterFor(timeZone).formatToParts(instant);
  const part = (type: Intl.DateTimeFormatPartTypes): string => {
    const value = parts.find((p) => p.type === type)?.value;
    if (value === undefined) throw new RangeError(`calendarDate: missing ${type}`);
    return value;
  };
  return `${part("year")}-${part("month")}-${part("day")}` as CalendarDate;
}
