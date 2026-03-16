"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  formatCurrency,
  formatDate,
} from "@/features/design-system/lib/formatters";

interface Transaction {
  id: string;
  amount: number;
  date: string;
  name: string | null;
  merchantName: string | null;
  categoryPrimary: string | null;
  pending: number | null;
  logoUrl: string | null;
}

interface TransactionListProps {
  initialTransactions: Transaction[];
  initialTotal: number;
  categories: string[];
}

const PAGE_SIZE = 50;

export function TransactionList({
  initialTransactions,
  initialTotal,
  categories,
}: TransactionListProps) {
  const [transactions, setTransactions] =
    useState<Transaction[]>(initialTransactions);
  const [total, setTotal] = useState(initialTotal);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [offset, setOffset] = useState(0);
  const [isPending, startTransition] = useTransition();

  // Debounced search
  const [debouncedSearch, setDebouncedSearch] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchTransactions = useCallback(
    async (newOffset = 0, append = false) => {
      const params = new URLSearchParams();
      if (debouncedSearch) params.set("search", debouncedSearch);
      if (category) params.set("category", category);
      if (startDate) params.set("startDate", startDate);
      if (endDate) params.set("endDate", endDate);
      params.set("limit", String(PAGE_SIZE));
      params.set("offset", String(newOffset));

      try {
        const res = await fetch(
          `/api/plaid/transactions?${params.toString()}`
        );
        if (!res.ok) return;
        const data = await res.json();

        if (append) {
          setTransactions((prev) => [...prev, ...data.transactions]);
        } else {
          setTransactions(data.transactions);
        }
        setTotal(data.total);
        setOffset(newOffset);
      } catch (err) {
        console.error("Failed to fetch transactions:", err);
      }
    },
    [debouncedSearch, category, startDate, endDate]
  );

  // Re-fetch when filters change
  useEffect(() => {
    startTransition(() => {
      fetchTransactions(0);
    });
  }, [fetchTransactions]);

  const hasMore = offset + PAGE_SIZE < total;

  return (
    <div className="col-span-full space-y-4">
      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Input
          placeholder="Search transactions..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="sm:max-w-xs"
        />
        <Select value={category} onValueChange={(val) => setCategory(val ?? "")}>
          <SelectTrigger className="sm:max-w-[200px]">
            <SelectValue placeholder="All categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">All categories</SelectItem>
            {categories.map((cat) => (
              <SelectItem key={cat} value={cat}>
                {cat.replace(/_/g, " ")}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="flex gap-2">
          <Input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-36"
          />
          <Input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-36"
          />
        </div>
      </div>

      {/* Transaction rows */}
      <div className="rounded-xl border">
        {transactions.length === 0 ? (
          <p className="p-8 text-center text-muted-foreground">
            {isPending ? "Loading..." : "No transactions found"}
          </p>
        ) : (
          <div className="divide-y">
            {transactions.map((txn) => (
              <div
                key={txn.id}
                className={`flex items-center justify-between px-4 py-3 ${
                  txn.pending ? "opacity-60" : ""
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {txn.merchantName ?? txn.name ?? "Unknown"}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span>{formatDate(txn.date)}</span>
                      {txn.categoryPrimary && (
                        <Badge variant="secondary" className="text-[10px]">
                          {txn.categoryPrimary.replace(/_/g, " ")}
                        </Badge>
                      )}
                      {txn.pending ? (
                        <Badge variant="outline" className="text-[10px]">
                          Pending
                        </Badge>
                      ) : null}
                    </div>
                  </div>
                </div>
                <span
                  className={`ml-4 text-sm font-semibold whitespace-nowrap ${
                    txn.amount > 0
                      ? "text-red-600 dark:text-red-400"
                      : "text-green-600 dark:text-green-400"
                  }`}
                >
                  {txn.amount > 0 ? "-" : "+"}
                  {formatCurrency(Math.abs(txn.amount))}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Load more */}
      {hasMore && (
        <div className="flex justify-center">
          <Button
            variant="outline"
            onClick={() => fetchTransactions(offset + PAGE_SIZE, true)}
            disabled={isPending}
          >
            {isPending ? "Loading..." : `Load more (${total - offset - PAGE_SIZE} remaining)`}
          </Button>
        </div>
      )}

      <p className="text-center text-xs text-muted-foreground">
        Showing {Math.min(transactions.length, total)} of {total} transactions
      </p>
    </div>
  );
}
