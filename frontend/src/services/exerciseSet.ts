import type { Data } from "./types";

export const MIN_MODULE_QUESTIONS = 10;
export const MAX_MODULE_QUESTIONS = 15;

export function activeExerciseSet(
  row: Data,
  progressRow?: Data,
  useMain = false,
): { qs: any[][]; reinforcement: boolean } {
  const rawQuestions = Array.isArray(row.questions) ? row.questions : [];
  const isModule = (row.activity_type || "module") === "module";
  const main = isModule ? rawQuestions.slice(0, MAX_MODULE_QUESTIONS) : rawQuestions;
  if (!useMain && progressRow?.approved_level === "foundation") {
    const foundation =
      row.foundation_question?.length >= 3
        ? row.foundation_question
        : rawQuestions[0];
    if (!isModule)
      return { qs: foundation ? [foundation] : [], reinforcement: true };
    const qs = foundation
      ? [
          foundation,
          ...rawQuestions.filter((q: any[]) => q[0] !== foundation[0]),
        ].slice(0, main.length)
      : main;
    return { qs, reinforcement: true };
  }
  return { qs: main, reinforcement: false };
}
