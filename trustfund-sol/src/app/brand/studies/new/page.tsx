import Link from "next/link";
import { redirect } from "next/navigation";

import { StudyCreateForm } from "@/components/brand/StudyCreateForm";
import { requireBrandUser } from "@/lib/brand-auth";

export default async function NewStudyPage() {
  const auth = await requireBrandUser();
  if (auth.error) {
    redirect("/?next=/brand/studies/new");
  }

  return (
    <div className="space-y-4">
      <Link href="/brand" className="text-sm text-tf-muted hover:text-tf-accent">
        ← Back to dashboard
      </Link>
      <StudyCreateForm />
    </div>
  );
}