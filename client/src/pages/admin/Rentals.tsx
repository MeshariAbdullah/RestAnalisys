import React, { useState } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import {
  FileText,
  Search,
  ChevronRight,
  Calendar,
  AlertTriangle,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { rentalsApi, formatSar, type Rental } from "@/lib/api";

const STATUS_COLORS: Record<string, string> = {
  pending_risk_review: "bg-neutral-100 text-neutral-700",
  pending_legal_signing: "bg-blue-100 text-blue-700",
  pending_payment: "bg-purple-100 text-purple-700",
  confirmed: "bg-indigo-100 text-indigo-700",
  out_for_delivery: "bg-amber-100 text-amber-700",
  active: "bg-green-100 text-green-700",
  return_in_transit: "bg-cyan-100 text-cyan-700",
  under_inspection: "bg-orange-100 text-orange-700",
  closed: "bg-neutral-100 text-neutral-600",
  closed_with_penalty: "bg-yellow-100 text-yellow-700",
  in_dispute: "bg-red-100 text-red-700",
  enforcement: "bg-red-200 text-red-800",
  cancelled: "bg-neutral-100 text-neutral-500",
};

const ALL_STATUSES = [
  "pending_risk_review",
  "pending_legal_signing",
  "pending_payment",
  "confirmed",
  "out_for_delivery",
  "active",
  "return_in_transit",
  "under_inspection",
  "closed",
  "closed_with_penalty",
  "in_dispute",
  "enforcement",
  "cancelled",
];

export default function AdminRentals() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const { data, isLoading } = useQuery({
    queryKey: ["admin-all-rentals"],
    queryFn: () => rentalsApi.list(),
  });

  const rentals = data ?? [];

  const filtered = rentals
    .filter((r: Rental) =>
      statusFilter === "all" ? true : r.status === statusFilter
    )
    .filter((r: Rental) =>
      search
        ? r.reference.toLowerCase().includes(search.toLowerCase()) ||
          String(r.id).includes(search)
        : true
    );

  const statusCounts = ALL_STATUSES.reduce(
    (acc, s) => {
      acc[s] = rentals.filter((r: Rental) => r.status === s).length;
      return acc;
    },
    {} as Record<string, number>
  );

  const activeStatuses = ALL_STATUSES.filter((s) => statusCounts[s] > 0);

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <h1 className="text-3xl font-bold mb-2">All Rentals</h1>
      <p className="text-neutral-500 mb-6">
        Platform-wide rental overview with {rentals.length} total rentals.
      </p>

      {/* Status summary chips */}
      <div className="flex flex-wrap gap-2 mb-6">
        <button
          onClick={() => setStatusFilter("all")}
          className={`text-xs px-3 py-1.5 rounded-full border transition-all ${
            statusFilter === "all"
              ? "bg-neutral-900 text-white border-neutral-900"
              : "bg-white border-neutral-200 hover:border-neutral-400"
          }`}
        >
          All ({rentals.length})
        </button>
        {activeStatuses.map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(statusFilter === s ? "all" : s)}
            className={`text-xs px-3 py-1.5 rounded-full border transition-all ${
              statusFilter === s
                ? "bg-neutral-900 text-white border-neutral-900"
                : `${STATUS_COLORS[s] ?? "bg-neutral-100"} border-transparent hover:opacity-80`
            }`}
          >
            {s.replace(/_/g, " ")} ({statusCounts[s]})
          </button>
        ))}
      </div>

      <div className="relative max-w-sm mb-6">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
        <Input
          placeholder="Search by reference or ID…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {isLoading ? (
        <p className="text-neutral-500">Loading…</p>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center text-neutral-500">
            <FileText className="w-12 h-12 mx-auto mb-3 text-neutral-300" />
            No rentals match your filters.
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead className="border-b bg-neutral-50 text-left">
                <tr>
                  <th className="p-4 font-medium">Reference</th>
                  <th className="p-4 font-medium">Status</th>
                  <th className="p-4 font-medium">Period</th>
                  <th className="p-4 font-medium text-right">Total</th>
                  <th className="p-4 font-medium text-right">Commitment</th>
                  <th className="p-4 w-10" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((r: Rental) => {
                  const isLate =
                    r.status === "active" &&
                    new Date(r.endDate) < new Date();
                  return (
                    <tr key={r.id} className="border-b last:border-0 hover:bg-neutral-50">
                      <td className="p-4">
                        <p className="font-mono font-medium">{r.reference}</p>
                        <p className="text-xs text-neutral-500 mt-0.5">
                          ID #{r.id} · Asset #{r.assetId}
                        </p>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-1.5">
                          <Badge
                            className={`border-0 ${STATUS_COLORS[r.status] ?? "bg-neutral-100"}`}
                          >
                            {r.status.replace(/_/g, " ")}
                          </Badge>
                          {isLate && (
                            <AlertTriangle className="w-4 h-4 text-red-500" />
                          )}
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-1.5 text-xs text-neutral-600">
                          <Calendar className="w-3.5 h-3.5" />
                          {r.startDate} → {r.endDate}
                        </div>
                        <p className="text-xs text-neutral-500 mt-0.5">
                          {r.durationDays} days
                        </p>
                      </td>
                      <td className="p-4 text-right font-mono">
                        {formatSar(r.totalPayableHalalas)}
                      </td>
                      <td className="p-4 text-right">
                        <p className="font-mono text-xs">
                          {formatSar(r.legalCommitmentHalalas)}
                        </p>
                        <p className="text-[10px] text-neutral-500">
                          {r.legalCommitmentPct}%
                        </p>
                      </td>
                      <td className="p-4">
                        <Link href={`/rentals/${r.id}`}>
                          <a className="text-neutral-400 hover:text-neutral-600">
                            <ChevronRight className="w-4 h-4" />
                          </a>
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
