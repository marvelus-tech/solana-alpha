import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PublicKey } from "@solana/web3.js";

import { FundStudyPanel } from "@/components/brand/FundStudyPanel";
import { SubmissionReviewCard } from "@/components/brand/SubmissionReviewCard";
import { requireBrandUser } from "@/lib/brand-auth";
import { hexToChainStudyId } from "@/lib/chain-study-id";
import { prisma } from "@/lib/db";
import { getServerEnv, getPublicEnv } from "@/lib/env";
import {
  findStudyPda,
  findStudyVaultAta,
  getTrustfundProgramId,
} from "@/lib/trustfund/pdas";

type PageProps = { params: Promise<{ id: string }> };

export default async function StudyDetailPage({ params }: PageProps) {
  const auth = await requireBrandUser();
  if (auth.error) {
    redirect("/?next=/brand");
  }

  const { id } = await params;
  const study = await prisma.study.findFirst({
    where: { id, brandId: auth.user!.id },
    include: {
      submissions: {
        where: { status: "SUBMITTED" },
        orderBy: { submittedAt: "desc" },
        include: { tester: { select: { walletAddress: true } } },
      },
    },
  });
  if (!study) {
    notFound();
  }

  const serverEnv = getServerEnv();
  const publicEnv = getPublicEnv();
  const programId = getTrustfundProgramId(serverEnv.TRUSTFUND_PROGRAM_ID);
  const brandPk = new PublicKey(auth.user!.walletAddress);
  const mintPk = new PublicKey(serverEnv.USDC_MINT);
  const chainStudyId = hexToChainStudyId(study.chainStudyId);
  const [studyPda] = findStudyPda(programId, brandPk, chainStudyId);
  const vaultAta = findStudyVaultAta(mintPk, studyPda);

  const funding = {
    requiredDepositUsdc: study.requiredDepositUsdc.toString(),
    platformFeeBps: serverEnv.PLATFORM_FEE_BPS,
    usdcMint: publicEnv.NEXT_PUBLIC_USDC_MINT,
    programId: publicEnv.NEXT_PUBLIC_TRUSTFUND_PROGRAM_ID,
    studyPda: studyPda.toBase58(),
    vaultAta: vaultAta.toBase58(),
    chainStudyId: study.chainStudyId,
  };

  const tasks = study.tasks as { title: string; instructions: string }[];

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link href="/brand" className="text-sm text-tf-muted hover:text-tf-accent">
        ← Dashboard
      </Link>

      <div className="tf-card space-y-2">
        <h1 className="text-2xl font-semibold">{study.title}</h1>
        <p className="text-sm text-tf-muted">Status: {study.status}</p>
        {study.description ? (
          <p className="text-sm">{study.description}</p>
        ) : null}
        <p className="text-sm">
          Prototype:{" "}
          <a
            href={study.prototypeUrl}
            className="text-tf-accent hover:underline"
            target="_blank"
            rel="noreferrer"
          >
            {study.prototypeUrl}
          </a>
        </p>
        <p className="text-sm text-tf-muted">
          Slots: {study.slotsFilled}/{study.totalSlots} · Payout:{" "}
          {study.payoutUsdcPerTester.toString()} USDC each
        </p>
        {study.vaultAta ? (
          <p className="break-all text-xs text-tf-muted">Vault: {study.vaultAta}</p>
        ) : null}
        {study.depositTxSignature ? (
          <p className="break-all text-xs text-tf-muted">
            Deposit tx: {study.depositTxSignature}
          </p>
        ) : null}
      </div>

      <FundStudyPanel
        study={{
          id: study.id,
          status: study.status,
          title: study.title,
          totalSlots: study.totalSlots,
          slotsFilled: study.slotsFilled,
        }}
        funding={funding}
      />

      <div className="tf-card space-y-3">
        <h2 className="font-semibold">Review queue</h2>
        <p className="text-xs text-tf-muted">
          Watch each recording, add notes, then approve on-chain USDC payout from this
          study vault or reject to release the hold with no transfer.
        </p>
        {study.submissions.length === 0 ? (
          <p className="text-sm text-tf-muted">No submissions waiting for review.</p>
        ) : (
          <ul className="space-y-4">
            {study.submissions.map((sub, index) => (
              <li key={sub.id}>
                <SubmissionReviewCard
                  submissionId={sub.id}
                  label={`${index + 1}. Tester ${sub.tester.walletAddress.slice(0, 4)}…${sub.tester.walletAddress.slice(-4)} · ${sub.status}`}
                  payoutUsdc={study.payoutUsdcPerTester.toString()}
                />
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="tf-card space-y-3">
        <h2 className="font-semibold">Tasks</h2>
        <ol className="list-decimal space-y-3 pl-5 text-sm">
          {tasks.map((t) => (
            <li key={t.title}>
              <p className="font-medium">{t.title}</p>
              <p className="text-tf-muted">{t.instructions}</p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}