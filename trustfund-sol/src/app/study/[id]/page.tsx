import { redirect } from "next/navigation";

type PageProps = { params: Promise<{ id: string }> };

export default async function StudyEntryPage({ params }: PageProps) {
  const { id } = await params;
  redirect(`/tester/studies/${id}`);
}