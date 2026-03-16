import { ComplaintsList } from "@/features/complaints/components/ComplaintsList";

export default function ComplaintsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Your Complaints</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Track and manage your CFPB complaint drafts and submissions.
        </p>
      </div>
      <ComplaintsList />
    </div>
  );
}
