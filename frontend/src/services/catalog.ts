import type { Data } from "./types";

export const grades = {
  SD: [1, 2, 3, 4, 5, 6],
  SMP: [7, 8, 9],
} as const;

export type LevelChoice = keyof typeof grades;

export function inferItemLevel(item: Data): LevelChoice {
  return String(item.level).toUpperCase() === "SMP" ||
    String(item.subject).toUpperCase().startsWith("SMP ")
    ? "SMP"
    : "SD";
}

export function gradeItems(list: Data[], level: LevelChoice, grade: number) {
  return list.filter(
    (item) => Number(item.grade) === grade && inferItemLevel(item) === level,
  );
}

export function isModule(item: Data) {
  return (item.activity_type || "module") === "module";
}
