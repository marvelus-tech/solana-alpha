import { StudyStatus, SubmissionStatus } from "@prisma/client";

import { prisma } from "@/lib/db";
import { assertStudyTransition, StudyStatusError } from "@/lib/study-status";

const TERMINAL: SubmissionStatus[] = [
  SubmissionStatus.REJECTED,
  SubmissionStatus.PAID,
];

type TxClient = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];

/** Move study toward REVIEWING / COMPLETED based on submission rows. */
export async function refreshStudyReviewStatus(
  studyId: string,
  tx: TxClient = prisma,
): Promise<StudyStatus> {
  const study = await tx.study.findUnique({
    where: { id: studyId },
    include: { submissions: true },
  });
  if (!study) {
    throw new StudyStatusError("Study not found");
  }

  let status = study.status;
  const hasSubmitted = study.submissions.some(
    (s) => s.status === SubmissionStatus.SUBMITTED,
  );

  if (status === StudyStatus.ACTIVE && hasSubmitted) {
    status = assertStudyTransition(status, "activeToReviewing");
  }

  const awaitingReview = study.submissions.some(
    (s) => s.status === SubmissionStatus.SUBMITTED,
  );
  const slotsFull = study.slotsFilled >= study.totalSlots;
  const allTerminal =
    study.submissions.length > 0 &&
    study.submissions.every((s) => TERMINAL.includes(s.status));

  if (
    status === StudyStatus.REVIEWING &&
    slotsFull &&
    !awaitingReview &&
    allTerminal
  ) {
    status = assertStudyTransition(status, "reviewingToCompleted");
  }

  if (status !== study.status) {
    await tx.study.update({ where: { id: studyId }, data: { status } });
  }

  return status;
}