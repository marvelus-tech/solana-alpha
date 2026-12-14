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

/** Phase 2 stubs: throw if invoked before later phases wire them. */
export function assertStubTransition(
  current: StudyStatus,
  transition: Exclude<StudyTransition, "draftToFunded" | "fundedToActive">,
): StudyStatus {
  if (transition === "anyToCanceled") {
    return assertStudyTransition(current, transition);
  }
  throw new StudyStatusError(
    `${transition} is not implemented until a later phase`,
  );
}