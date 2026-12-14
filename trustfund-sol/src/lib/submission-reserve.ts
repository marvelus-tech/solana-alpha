import { Decimal } from "@prisma/client/runtime/library";
import { PaymentKind, PaymentStatus, Prisma, SubmissionStatus } from "@prisma/client";

import { prisma } from "@/lib/db";

const BLOCKING_STATUSES: SubmissionStatus[] = [
  SubmissionStatus.PENDING,
  SubmissionStatus.SUBMITTED,
  SubmissionStatus.APPROVED,
  SubmissionStatus.PAID,
];

export type ReserveSubmissionResult =
  | { ok: true; submissionId: string }
  | { ok: false; code: "not_active" | "slots_full" | "already_pending"; message: string };

/** Atomically reserve a study slot, create PENDING submission, and ledger HOLD row. */
export async function reserveSubmissionSlot(
  studyId: string,
  testerId: string,
): Promise<ReserveSubmissionResult> {
  return prisma.$transaction(async (tx) => {
    const study = await tx.study.findUnique({ where: { id: studyId } });
    if (!study || study.status !== "ACTIVE") {
      return {
        ok: false,
        code: "not_active",
        message: "Study is not open for testers.",
      };
    }

    const existing = await tx.submission.findUnique({
      where: { studyId_testerId: { studyId, testerId } },
    });
    if (existing && BLOCKING_STATUSES.includes(existing.status)) {
      return {
        ok: false,
        code: "already_pending",
        message: "You already have an open submission for this study.",
      };
    }

    const updated = await tx.study.updateMany({
      where: {
        id: studyId,
        status: "ACTIVE",
        slotsFilled: { lt: study.totalSlots },
      },
      data: { slotsFilled: { increment: 1 } },
    });
    if (updated.count !== 1) {
      return {
        ok: false,
        code: "slots_full",
        message: "No slots remaining on this study.",
      };
    }

    const payout = study.payoutUsdcPerTester as Decimal;
    const submission = await tx.submission.create({
      data: {
        studyId,
        testerId,
        status: SubmissionStatus.PENDING,
      },
    });

    await tx.payment.create({
      data: {
        studyId,
        submissionId: submission.id,
        userId: testerId,
        kind: PaymentKind.HOLD,
        amountUsdc: payout,
        status: PaymentStatus.PENDING,
      },
    });

    return { ok: true, submissionId: submission.id };
  });
}

/** Release slot and HOLD when a submission is rejected (Phase 4+; callable from review flow). */
export async function releaseRejectedSubmission(
  submissionId: string,
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const submission = await tx.submission.findUnique({
      where: { id: submissionId },
      include: { study: true },
    });
    if (!submission || submission.status !== SubmissionStatus.REJECTED) {
      return;
    }

    await tx.study.update({
      where: { id: submission.studyId },
      data: { slotsFilled: { decrement: 1 } },
    });

    await tx.payment.updateMany({
      where: {
        submissionId,
        kind: PaymentKind.HOLD,
        status: PaymentStatus.PENDING,
      },
      data: { status: PaymentStatus.RELEASED },
    });
  });
}

export function serializableStudy(study: Prisma.StudyGetPayload<object>) {
  return {
    ...study,
    payoutUsdcPerTester: study.payoutUsdcPerTester.toString(),
    requiredDepositUsdc: study.requiredDepositUsdc.toString(),
    fundedAmountUsdc: study.fundedAmountUsdc?.toString() ?? null,
  };
}