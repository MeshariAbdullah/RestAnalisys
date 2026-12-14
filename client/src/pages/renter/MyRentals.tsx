import React from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import {
  Package,
  CheckCircle,
  Clock,
  AlertCircle,
  Truck,
  Search as SearchIcon,
  ShieldAlert,
  ChevronRight,
  AlertTriangle,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { rentalsApi, formatSar, type Rental } from "@/lib/api";

const STATUS_META: Record<string, { color: string; icon: typeof Clock; label: string }> = {
  pending_risk_review: { color: "bg-neutral-200 text-neutral-700", icon: Clock, label: "Risk review" },
  pending_legal_signing: { color: "bg-purple-100 text-purple-700", icon: Clock, label: "Awaiting signature" },
  pending_payment: { color: "bg-amber-100 text-amber-800", icon: Clock, label: "Awaiting payment" },
  confirmed: { color: "bg-indigo-100 text-indigo-700", icon: CheckCircle, label: "Confirmed" },
  out_for_delivery: { color: "bg-blue-100 text-blue-700", icon: Truck, label: "Out for delivery" },
  active: { color: "bg-green-100 text-green-700", icon: CheckCircle, label: "Active" },
  return_in_transit: { color: "bg-cyan-100 text-cyan-700", icon: Truck, label: "Return in transit" },
  under_inspection: { color: "bg-orange-100 text-orange-700", icon: SearchIcon, label: "Under inspection" },
  closed: { color: "bg-neutral-100 text-neutral-600", icon: CheckCircle, label: "Closed" },
  closed_with_penalty: { color: "bg-yellow-100 text-yellow-700", icon: AlertCircle, label: "Closed (penalty)" },
  in_dispute: { color: "bg-red-100 text-red-700", icon: ShieldAlert, label: "In dispute" },
  enforcement: { color: "bg-red-200 text-red-800", icon: AlertCircle, label: "Enforcement" },
  cancelled: { color: "bg-neutral-200 text-neutral-600", icon: AlertCircle, label: "Cancelled" },
};

const DEFAULT_META = { color: "bg-neutral-200 text-neutral-700", icon: Clock, label: "Unknown" };

function StatusBadge({ status }: { status: string }) {
  const meta = STATUS_META[status] ?? DEFAULT_META;
  const Icon = meta.icon;
  return (
    <Badge className={`${meta.color} hover:${meta.color} border-0`}>
      <Icon className="w-3 h-3 mr-1" />
      {meta.label}
    </Badge>
  );
}

export default function MyRentals() {
  const { data, isLoading } = useQuery({
    queryKey: ["rentals-mine"],
    queryFn: () => rentalsApi.mine(),
  });

  const rentals = data ?? [];
  const activeRentals = rentals.filter((r: Rental) =>
    ["confirmed", "out_for_delivery", "active", "return_in_transit", "under_inspection"].includes(r.status)
  );
  const pastRentals = rentals.filter((r: Rental) =>
    !["confirmed", "out_for_delivery", "active", "return_in_transit", "under_inspection",
      "pending_risk_review", "pending_legal_signing", "pending_payment"].includes(r.status)
  );
  const pendingRentals = rentals.filter((r: Rental) =>
    ["pending_risk_review", "pending_legal_signing", "pending_payment"].includes(r.status)
  );

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <h1 className="text-3xl font-bold mb-2">My rentals</h1>
      <p className="text-neutral-500 mb-8">
        Track contracts, shipments and returns.
      </p>

      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-32 rounded-xl bg-neutral-100 animate-pulse"
            />
          ))}
        </div>
      ) : rentals.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center text-neutral-500">
            <Package className="w-12 h-12 mx-auto mb-3 text-neutral-300" />
            <p>You haven't rented anything yet.</p>
            <a
              href="/browse"
              className="text-amber-600 hover:underline text-sm mt-2 inline-block"
            >
              Browse the collection →
            </a>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-8">
          {pendingRentals.length > 0 && (
            <RentalSection title="Pending" count={pendingRentals.length} rentals={pendingRentals} />
          )}
          {activeRentals.length > 0 && (
            <RentalSection title="Active" count={activeRentals.length} rentals={activeRentals} />
          )}
          {pastRentals.length > 0 && (
            <RentalSection title="Completed" count={pastRentals.length} rentals={pastRentals} />
          )}
        </div>
      )}
    </div>
  );
}

function RentalSection({ title, count, rentals }: { title: string; count: number; rentals: Rental[] }) {
  return (
    <div>
      <h2 className="text-lg font-semibold mb-3">
        {title}{" "}
        <span className="text-sm font-normal text-neutral-500">({count})</span>
      </h2>
      <div className="space-y-3">
        {rentals.map((r: Rental) => (
          <RentalCard key={r.id} rental={r} />
        ))}
      </div>
    </div>
  );
}

function RentalCard({ rental: r }: { rental: Rental }) {
  const isOverdue = r.status === "active" && new Date(r.endDate) < new Date();

  return (
    <Link href={`/rentals/${r.id}`}>
      <a className="block">
        <Card className={`hover:shadow-md transition-shadow cursor-pointer ${isOverdue ? "border-red-300 bg-red-50/30" : ""}`}>
          <CardContent className="p-6">
            <div className="flex items-start justify-between gap-6 flex-wrap">
              <div className="flex-1 min-w-0">
                <p className="font-mono text-xs text-neutral-500">
                  {r.reference}
                </p>
                <p className="font-semibold mt-1">
                  {r.startDate} → {r.endDate}{" "}
                  <span className="text-neutral-500 font-normal">
                    ({r.durationDays} days)
                  </span>
                </p>
                <div className="mt-3 flex items-center gap-2">
                  <StatusBadge status={r.status} />
                  {isOverdue && (
                    <Badge className="bg-red-100 text-red-700 border-0">
                      <AlertTriangle className="w-3 h-3 mr-1" />
                      Overdue
                    </Badge>
                  )}
                </div>
              </div>
              <div className="text-right flex items-center gap-3">
                <div>
                  <p className="text-xs text-neutral-500 uppercase">Total</p>
                  <p className="font-bold text-lg">
                    {formatSar(r.totalPayableHalalas)}
                  </p>
                  <p className="text-[11px] text-neutral-500 mt-1">
                    Commitment {formatSar(r.legalCommitmentHalalas)} (
                    {r.legalCommitmentPct}%)
                  </p>
                </div>
                <ChevronRight className="w-5 h-5 text-neutral-400" />
              </div>
            </div>
          </CardContent>
        </Card>
      </a>
    </Link>
  );
}
