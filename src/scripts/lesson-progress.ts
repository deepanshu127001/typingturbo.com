import { LESSONS, lessonLabel } from '../config/lessons';
import { readRuns } from './history';

/** Accuracy that counts as having learnt a lesson. */
export const PASS = 95;

/** The best accuracy reached in each lesson, by lesson id. */
export function lessonProgress(): Map<string, number> {
  const ids = new Map(LESSONS.map((lesson) => [lessonLabel(lesson), lesson.id]));
  const best = new Map<string, number>();
  for (const { kind, name, accuracy = 0 } of readRuns()) {
    const id = kind === 'lesson' && ids.get(name);
    if (id) best.set(id, Math.max(accuracy, best.get(id) ?? 0));
  }
  return best;
}
