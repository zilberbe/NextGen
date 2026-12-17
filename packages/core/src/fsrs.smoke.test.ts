// Smoke test: proves ts-fsrs installs, typechecks under NodeNext and runs in this setup.
// It checks the library's basic behavior, not our scheduling rules (those arrive with M4).
import { DefaultScheduler, Rating } from "ts-fsrs";
import { describe, expect, it } from "vitest";

// A fixed instant so the results are the same on every run.
const now = new Date("2026-12-17T08:00:00.000Z");

describe("ts-fsrs smoke test", () => {
  it("schedules a new card after its first review", async () => {
    // The model is named explicitly, so a library update cannot switch it without a code change.
    const scheduler = await DefaultScheduler({ version: "FSRS-7", enableFuzz: false });
    const card = scheduler.newCard({ now });

    const good = scheduler.review({ card, grade: Rating.Good, now }).card;
    const again = scheduler.review({ card, grade: Rating.Again, now }).card;

    expect(good.reps).toBe(1);
    expect(good.dueAt.getTime()).toBeGreaterThan(now.getTime());
    expect(again.dueAt.getTime()).toBeLessThan(good.dueAt.getTime());
    // review() returns a new card and leaves the input as it was.
    expect(card.reps).toBe(0);
  });
});
