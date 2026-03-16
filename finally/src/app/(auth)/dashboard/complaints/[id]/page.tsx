import { ComplaintEditor } from "@/features/complaints/components/ComplaintEditor";

export default async function ComplaintDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <ComplaintEditor complaintId={id} />
    </div>
  );
}
