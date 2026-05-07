import { DEFAULT_STEPS } from '../../data/defaultSteps';
import type { AlarmStep, DraftAlarmStep } from '../../types/alarm';

const MAX_STEPS = 6;

export function createDraftStep(overrides: Partial<AlarmStep> & { title?: string } = {}): AlarmStep {
  const fallbackId = overrides.id ?? `custom-${Math.random().toString(36).slice(2, 10)}`;

  return {
    id: fallbackId,
    title: overrides.title ?? 'New step',
    delaySeconds: overrides.delaySeconds ?? 0,
    emoji: overrides.emoji ?? '⏰',
    qrLabel: overrides.qrLabel ?? (overrides.title ?? 'New step'),
    kind: overrides.kind ?? 'custom',
  };
}

export function sanitizeRoutineSteps(draftSteps: Array<AlarmStep | DraftAlarmStep>): AlarmStep[] {
  const trimmed = draftSteps.slice(0, MAX_STEPS).map((step, index) => {
    const normalized = createDraftStep(step as Partial<AlarmStep>);
    const title = normalized.title.trim();
    const qrLabel = normalized.qrLabel.trim();

    if (!title) {
      throw new Error(`Step ${index + 1} title is required.`);
    }

    if (normalized.delaySeconds < 0) {
      throw new Error(`Step ${index + 1} delay must be zero or positive.`);
    }

    return {
      ...normalized,
      title,
      qrLabel: qrLabel || title,
      emoji: normalized.emoji.trim() || '⏰',
    };
  });

  if (trimmed.length === 0) {
    return DEFAULT_STEPS;
  }

  return trimmed;
}

export function canAddMoreSteps(steps: AlarmStep[]): boolean {
  return steps.length < MAX_STEPS;
}

export const routineStepLimit = MAX_STEPS;
