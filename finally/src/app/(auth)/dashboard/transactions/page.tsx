import { auth } from "@/features/auth/lib/auth";
import { redirect } from "next/navigation";
import {
  getTransactions,
  getTransactionCategories,
} from "@/features/accounts/lib/plaid-transactions";
import { TransactionList } from "@/features/accounts/components/TransactionList";
import { PlaidLinkButton } from "@/features/accounts/components/PlaidLinkButton";

export default async function TransactionsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const [{ transactions, total }, categories] = await Promise.all([
    getTransactions(session.user.id),
    getTransactionCategories(session.user.id),
  ]);

  return (
    <div className="col-span-full space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Transaction History
          </h1>
          <p className="text-sm text-muted-foreground">
            Search and browse transactions across all connected accounts
          </p>
        </div>
      </div>

      {/* Content */}
      {transactions.length === 0 && total === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed p-12 text-center">
          <p className="mb-4 text-muted-foreground">
            Connect a bank account to see your transactions
          </p>
          <PlaidLinkButton />
        </div>
      ) : (
        <TransactionList
          initialTransactions={transactions}
          initialTotal={total}
          categories={categories}
        />
      )}
    </div>
  );
}
