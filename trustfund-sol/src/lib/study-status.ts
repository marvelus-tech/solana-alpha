import { StudyStatus } from "@prisma/client";

export type StudyTransition =
  | "draftToFunded"
  | "fundedToActive"
  | "activeToReviewing"
  | "reviewingToCompleted"
  | "anyToCanceled";

const ALLOWED: Record<StudyTransition, { from: StudyStatus[]; to: StudyStatus }> = {
  draftToFunded: { from: [StudyStatus.DRAFT], to: StudyStatus.FUNDED },
  fundedToActive: { from: [StudyStatus.FUNDED], to: StudyStatus.ACTIVE },
  activeToReviewing: { from: [StudyStatus.ACTIVE], to: StudyStatus.REVIEWING },
  reviewingToCompleted: {
    from: [StudyStatus.REVIEWING],
    to: StudyStatus.COMPLETED,
  },
  anyToCanceled: {
    from: [
      StudyStatus.DRAFT,
      StudyStatus.FUNDED,
      StudyStatus.ACTIVE,
      StudyStatus.REVIEWING,
    ],
    to: StudyStatus.CANCELED,
  },
};

export class StudyStatusError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StudyStatusError";
  }
}

export function assertStudyTransition(
  current: StudyStatus,
  transition: StudyTransition,
): StudyStatus {
  const rule = ALLOWED[transition];
  if (!rule.from.includes(current)) {
    throw new StudyStatusError(
      `Cannot apply ${transition} while study is ${current}`,
    );
  }
  return rule.to;
}

/** @deprecated Use assertStudyTransition directly (wired in Phase 4). */
export function assertStubTransition(
  current: StudyStatus,
  transition: StudyTransition,
): StudyStatus {
  return assertStudyTransition(current, transition);
}