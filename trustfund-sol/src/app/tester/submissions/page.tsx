import Link from "next/link";
import { redirect } from "next/navigation";

import { getSession, roleCanAccessTester } from "@/lib/auth-server";
import { prisma } from "@/lib/db";

export default async function TesterSubmissionsPage() {
  const session = await getSession();
  if (!session || !roleCanAccessTester(session.role)) {
    redirect("/?next=/tester/submissions");
  }

  const submissions = await prisma.submission.findMany({
    where: { testerId: session.sub },
    include: {
      study: { select: { title: true, payoutUsdcPerTester: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <Link href="/tester" className="text-sm text-tf-muted hover:text-tf-accent">
        ← Tester feed
      </Link>
      <h1 className="text-2xl font-semibold">My submissions</h1>
      {submissions.length === 0 ? (
        <p className="text-tf-muted">No submissions yet.</p>
      ) : (
        <ul className="space-y-3">
          {submissions.map((s) => (
            <li key={s.id} className="tf-card text-sm">
              <p className="font-medium">{s.study.title}</p>
              <p className="text-tf-muted">
                Status: {s.status} · Payout if approved:{" "}
                {s.study.payoutUsdcPerTester.toString()} USDC
              </p>
              <p className="text-xs text-tf-muted">
                Started {s.createdAt.toISOString().slice(0, 10)}
                {s.submittedAt
                  ? ` · Submitted ${s.submittedAt.toISOString().slice(0, 10)}`
                  : ""}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}