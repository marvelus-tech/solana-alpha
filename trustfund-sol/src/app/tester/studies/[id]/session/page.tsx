import { notFound, redirect } from "next/navigation";

import { BrowserGate } from "@/components/tester/BrowserGate";
import { RecordingSession } from "@/components/tester/RecordingSession";
import { getSession, roleCanAccessTester } from "@/lib/auth-server";
import { prisma } from "@/lib/db";
import type { studyTaskSchema } from "@/lib/study-schema";
import type { z } from "zod";

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ submission?: string }>;
};

export default async function RecordingSessionPage({
  params,
  searchParams,
}: PageProps) {
  const session = await getSession();
  if (!session || !roleCanAccessTester(session.role)) {
    redirect("/?next=/tester");
  }

  const { id } = await params;
  const { submission: submissionId } = await searchParams;
  if (!submissionId) {
    redirect(`/tester/studies/${id}`);
  }

  const study = await prisma.study.findUnique({ where: { id } });
  if (!study || study.status !== "ACTIVE") {
    notFound();
  }

  const submission = await prisma.submission.findFirst({
    where: {
      id: submissionId,
      studyId: id,
      testerId: session.sub,
      status: "PENDING",
    },
  });
  if (!submission) {
    notFound();
  }

  const tasks = study.tasks as z.infer<typeof studyTaskSchema>[];

  return (
    <BrowserGate>
      <RecordingSession
        studyId={id}
        submissionId={submission.id}
        title={study.title}
        prototypeUrl={study.prototypeUrl}
        tasks={tasks}
        minDurationSeconds={study.minDurationSeconds}
        payoutUsdc={study.payoutUsdcPerTester.toString()}
      />
    </BrowserGate>
  );
}