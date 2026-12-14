import Link from "next/link";
import { redirect } from "next/navigation";

import { getSession, roleCanAccessTester } from "@/lib/auth-server";
import { prisma } from "@/lib/db";
import { explorerTxUrl } from "@/lib/explorer";

function payoutLabel(status: string): string {
  switch (status) {
    case "SUBMITTED":
      return "Pending brand review";
    case "PAID":
      return "Approved (paid)";
    case "REJECTED":
      return "Rejected";
    case "PENDING":
      return "Recording in progress";
    default:
      return status;
  }
}

export default async function TesterSubmissionsPage() {
  const session = await getSession();
  if (!session || !roleCanAccessTester(session.role)) {
    redirect("/?next=/tester/submissions");
  }

  const submissions = await prisma.submission.findMany({
    where: { testerId: session.sub },
    include: {
      study: { select: { title: true, payoutUsdcPerTester: true } },
      payments: {
        where: { kind: { in: ["PAYOUT", "HOLD"] } },
        orderBy: { createdAt: "desc" },
      },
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
          {submissions.map((s) => {
            const payoutTx =
              s.payoutTxSignature ??
              s.payments.find((p) => p.kind === "PAYOUT")?.txSignature ??
              null;
            return (
              <li key={s.id} className="tf-card text-sm">
                <p className="font-medium">{s.study.title}</p>
                <p className="text-tf-muted">
                  Submission: {s.status} · Payout: {payoutLabel(s.status)} ·{" "}
                  {s.study.payoutUsdcPerTester.toString()} USDC if approved
                </p>
                <p className="text-xs text-tf-muted">
                  Started {s.createdAt.toISOString().slice(0, 10)}
                  {s.submittedAt
                    ? ` · Submitted ${s.submittedAt.toISOString().slice(0, 10)}`
                    : ""}
                </p>
                {payoutTx ? (
                  <a
                    href={explorerTxUrl(payoutTx)}
                    className="mt-2 inline-block text-xs text-tf-accent hover:underline"
                    target="_blank"
                    rel="noreferrer"
                  >
                    View payout on explorer
                  </a>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}