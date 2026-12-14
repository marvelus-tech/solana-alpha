import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { BrowserGate } from "@/components/tester/BrowserGate";
import { StartTestButton } from "@/components/tester/StartTestButton";
import { getSession, roleCanAccessTester } from "@/lib/auth-server";
import { prisma } from "@/lib/db";
import type { studyTaskSchema } from "@/lib/study-schema";
import type { z } from "zod";

type PageProps = { params: Promise<{ id: string }> };

export default async function TesterStudyDetailPage({ params }: PageProps) {
  const session = await getSession();
  if (!session || !roleCanAccessTester(session.role)) {
    redirect("/?next=/tester");
  }

  const { id } = await params;
  const study = await prisma.study.findUnique({ where: { id } });
  if (!study || study.status !== "ACTIVE") {
    notFound();
  }

  const brand = await prisma.user.findUnique({
    where: { id: study.brandId },
    select: { walletAddress: true, displayName: true },
  });
  const wallet = brand?.walletAddress ?? "";
  const pseudonym =
    brand?.displayName ?? `Brand${wallet.slice(0, 4)}…${wallet.slice(-4)}`;

  const existing = await prisma.submission.findUnique({
    where: {
      studyId_testerId: { studyId: id, testerId: session.sub },
    },
  });

  const tasks = study.tasks as z.infer<typeof studyTaskSchema>[];
  const slotsLeft = study.totalSlots - study.slotsFilled;

  return (
    <div className="space-y-6">
      <Link href="/tester" className="text-sm text-tf-muted hover:text-tf-accent">
        ← Feed
      </Link>
      <div className="tf-card space-y-3">
        <h1 className="text-2xl font-semibold">{study.title}</h1>
        <p className="text-sm text-tf-muted">Brand: {pseudonym}</p>
        {study.description ? <p className="text-sm">{study.description}</p> : null}
        <p className="text-sm">
          <span className="text-tf-muted">Est. duration:</span> ~{study.estimatedMinutes} minutes
        </p>
        <p className="text-sm">
          <span className="text-tf-muted">Payout on approval:</span>{" "}
          {study.payoutUsdcPerTester.toString()} USDC
        </p>
        <p className="text-sm text-tf-muted">
          {slotsLeft} slot{slotsLeft === 1 ? "" : "s"} remaining
        </p>
      </div>

      <TfCard title="Tasks">
        <ol className="list-decimal space-y-3 pl-5 text-sm">
          {tasks.map((t) => (
            <li key={t.id}>
              <p className="font-medium">{t.title}</p>
              <p className="text-tf-muted">{t.instructions}</p>
            </li>
          ))}
        </ol>
      </TfCard>

      <BrowserGate>
        {slotsLeft <= 0 ? (
          <p className="text-tf-muted">This study is full.</p>
        ) : existing?.status === "SUBMITTED" ||
          existing?.status === "APPROVED" ||
          existing?.status === "PAID" ? (
          <p className="text-tf-muted">You already completed this study.</p>
        ) : (
          <StartTestButton
            studyId={id}
            existingSubmissionId={
              existing?.status === "PENDING" ? existing.id : null
            }
          />
        )}
      </BrowserGate>
    </div>
  );
}

function TfCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="tf-card space-y-2">
      <h2 className="font-semibold">{title}</h2>
      {children}
    </div>
  );
}