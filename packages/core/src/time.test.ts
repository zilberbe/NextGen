// Pattern for every day-boundary test (streak, XP, queue): give instants in UTC, name the time
// zone explicitly, and cover both DST changes. vitest.config.ts sets the machine's own zone to
// Pacific/Kiritimati (UTC+14), so code that used the device's zone by mistake would fail here.
import { describe, expect, it } from "vitest";
import { calendarDate } from "./time.ts";

const JERUSALEM = "Asia/Jerusalem";
const at = (iso: string): Date => new Date(iso);

describe("calendarDate", () => {
  it("runs with the machine's own time zone set far from Israel", () => {
    expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe("Pacific/Kiritimati");
  });

  it("changes date at local midnight in winter (UTC+2)", () => {
    expect(calendarDate(at("2026-12-17T21:59:59.999Z"), JERUSALEM)).toBe("2026-12-17");
    expect(calendarDate(at("2026-12-17T22:00:00.000Z"), JERUSALEM)).toBe("2026-12-18");
  });

  it("changes date at local midnight in summer (UTC+3)", () => {
    expect(calendarDate(at("2026-07-01T20:59:59.999Z"), JERUSALEM)).toBe("2026-07-01");
    expect(calendarDate(at("2026-07-01T21:00:00.000Z"), JERUSALEM)).toBe("2026-07-02");
  });

  // 27 March 2026: clocks jump from 02:00 to 03:00, so the day lasts 23 hours.
  describe("on the 23-hour day when DST starts (27 March 2026)", () => {
    it("starts at midnight UTC+2", () => {
      expect(calendarDate(at("2026-03-26T21:59:59.999Z"), JERUSALEM)).toBe("2026-03-26");
      expect(calendarDate(at("2026-03-26T22:00:00.000Z"), JERUSALEM)).toBe("2026-03-27");
    });

    it("stays the same date across the skipped hour", () => {
      expect(calendarDate(at("2026-03-26T23:59:59.999Z"), JERUSALEM)).toBe("2026-03-27"); // 01:59 +02
      expect(calendarDate(at("2026-03-27T00:00:00.000Z"), JERUSALEM)).toBe("2026-03-27"); // 03:00 +03
    });

    it("ends at midnight UTC+3, 23 hours after it started", () => {
      expect(calendarDate(at("2026-03-27T20:59:59.999Z"), JERUSALEM)).toBe("2026-03-27");
      expect(calendarDate(at("2026-03-27T21:00:00.000Z"), JERUSALEM)).toBe("2026-03-28");
    });
  });

  // 25 October 2026: clocks fall back from 02:00 to 01:00, so the day lasts 25 hours.
  describe("on the 25-hour day when DST ends (25 October 2026)", () => {
    it("starts at midnight UTC+3", () => {
      expect(calendarDate(at("2026-10-24T20:59:59.999Z"), JERUSALEM)).toBe("2026-10-24");
      expect(calendarDate(at("2026-10-24T21:00:00.000Z"), JERUSALEM)).toBe("2026-10-25");
    });

    it("gives the same date to both 01:30s in the repeated hour", () => {
      expect(calendarDate(at("2026-10-24T22:30:00.000Z"), JERUSALEM)).toBe("2026-10-25"); // 01:30 +03
      expect(calendarDate(at("2026-10-24T23:30:00.000Z"), JERUSALEM)).toBe("2026-10-25"); // 01:30 +02
    });

    it("ends at midnight UTC+2, 25 hours after it started", () => {
      expect(calendarDate(at("2026-10-25T21:59:59.999Z"), JERUSALEM)).toBe("2026-10-25");
      expect(calendarDate(at("2026-10-25T22:00:00.000Z"), JERUSALEM)).toBe("2026-10-26");
    });
  });

  it("uses the given time zone, so one instant can be two dates", () => {
    const instant = at("2026-12-17T22:30:00.000Z");
    expect(calendarDate(instant, JERUSALEM)).toBe("2026-12-18");
    expect(calendarDate(instant, "UTC")).toBe("2026-12-17");
  });

  it("rejects an invalid time zone or Date", () => {
    expect(() => calendarDate(at("2026-12-17T12:00:00.000Z"), "Not/AZone")).toThrow(RangeError);
    expect(() => calendarDate(new Date(Number.NaN), JERUSALEM)).toThrow(RangeError);
  });
});
