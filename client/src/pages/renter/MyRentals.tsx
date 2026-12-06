import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Package, CheckCircle, Clock, AlertCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { rentalsApi, formatSar, type Rental } from "@/lib/api";

const STATUS_META: Record<string, { label: string; color: string; icon: typeof Clock }> = {
  pending_risk_review: { label: "Risk review", color: "bg-amber-100 text-amber-800", icon: Clock },
  pending_legal_signing: { label: "Awaiting signature", color: "bg-amber-100 text-amber-800", icon: Clock },
  pending_payment: { label: "Awaiting payment", color: "bg-amber-100 text-amber-800", icon: Clock },
  confirmed: { label: "Confirmed", color: "bg-blue-100 text-blue-700", icon: CheckCircle },
  out_for_delivery: { label: "Out for delivery", color: "bg-blue-100 text-blue-700", icon: Package },
  active: { label: "Active", color: "bg-green-100 text-green-700", icon: CheckCircle },
  return_in_transit: { label: "Return in transit", color: "bg-amber-100 text-amber-800", icon: Package },
  under_inspection: { label: "Under inspection", color: "bg-amber-100 text-amber-800", icon: Clock },
  closed: { label: "Closed", color: "bg-green-100 text-green-700", icon: CheckCircle },
  closed_with_penalty: { label: "Closed (penalty)", color: "bg-red-100 text-red-700", icon: AlertCircle },
  in_dispute: { label: "In dispute", color: "bg-red-100 text-red-700", icon: AlertCircle },
  enforcement: { label: "Enforcement", color: "bg-red-200 text-red-800", icon: AlertCircle },
  cancelled: { label: "Cancelled", color: "bg-neutral-200 text-neutral-600", icon: AlertCircle },
};

const DEFAULT_META = { label: "Unknown", color: "bg-neutral-200 text-neutral-700", icon: Clock };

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
      ) : !data || data.length === 0 ? (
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
        <div className="space-y-4">
          {data.map((r: Rental) => (
            <Card key={r.id}>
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
                    <div className="mt-3">
                      <StatusBadge status={r.status} />
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-neutral-500 uppercase">Total paid</p>
                    <p className="font-bold text-lg">
                      {formatSar(r.totalPayableHalalas)}
                    </p>
                    <p className="text-[11px] text-neutral-500 mt-1">
                      Commitment {formatSar(r.legalCommitmentHalalas)} (
                      {r.legalCommitmentPct}%)
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
