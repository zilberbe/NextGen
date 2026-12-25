// Public API of @nextgen/core: domain types for the entities in the spec's data model, and the
// time helpers. Scheduling, queue, streak and XP logic arrive with M4 and M5.

export { calendarDate, type CalendarDate } from "./time.ts";

declare const brand: unique symbol;

/**
 * An ID that only fits the entity it belongs to, so a card ID cannot be passed where a set ID is
 * expected. At runtime it is a plain string.
 */
export type Id<Entity extends string> = string & { readonly [brand]: Entity };

export type SubjectId = Id<"Subject">;
export type MaterialId = Id<"Material">;
export type CardSetId = Id<"CardSet">;
export type CardId = Id<"Card">;
export type ReviewId = Id<"Review">;
export type QuizId = Id<"Quiz">;
export type QuizQuestionId = Id<"QuizQuestion">;
export type QuizAttemptId = Id<"QuizAttempt">;
