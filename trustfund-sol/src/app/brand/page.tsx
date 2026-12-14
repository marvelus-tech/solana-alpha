import Link from "next/link";

import { StudyList } from "@/components/brand/StudyList";
import { requireBrandUser } from "@/lib/brand-auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";

export default async function BrandDashboardPage() {
  const auth = await requireBrandUser();
  if (auth.error) {
    redirect("/?next=/brand");
  }

  const studies = await prisma.study.findMany({
    where: { brandId: auth.user!.id },
    orderBy: { createdAt: "desc" },
  });

  const items = studies.map((s) => ({
    id: s.id,
    title: s.title,
    status: s.status,
    totalSlots: s.totalSlots,
    slotsFilled: s.slotsFilled,
    requiredDepositUsdc: s.requiredDepositUsdc.toString(),
    createdAt: s.createdAt.toISOString(),
  }));

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Brand dashboard</h1>
          <p className="text-sm text-tf-muted">
            Create studies, fund USDC vaults, and track slot fill (Phase 3).
          </p>
        </div>
        <Link href="/brand/studies/new" className="tf-btn-primary">
          New study
        </Link>
      </div>
      <StudyList studies={items} />
    </div>
  );
}