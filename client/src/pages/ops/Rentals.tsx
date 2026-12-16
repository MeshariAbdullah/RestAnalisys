import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Package,
  Truck,
  CheckCircle,
  RotateCcw,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { rentalsApi, formatSar, type Rental } from "@/lib/api";

const STATUS_COLORS: Record<string, string> = {
  confirmed: "bg-blue-100 text-blue-700",
  out_for_delivery: "bg-blue-100 text-blue-700",
  active: "bg-green-100 text-green-700",
  return_in_transit: "bg-amber-100 text-amber-800",
  under_inspection: "bg-amber-100 text-amber-800",
  closed: "bg-green-100 text-green-700",
  closed_with_penalty: "bg-red-100 text-red-700",
  enforcement: "bg-red-100 text-red-700",
  cancelled: "bg-neutral-200 text-neutral-600",
};

const ACTION_MAP: Record<string, { label: string; action: string; icon: typeof Truck }> = {
  confirmed: { label: "Mark Fulfilled", action: "fulfill", icon: Package },
  out_for_delivery: { label: "Mark Delivered", action: "delivered", icon: CheckCircle },
  active: { label: "Mark Returned", action: "returned", icon: RotateCcw },
};

export default function OpsRentals() {
  const qc = useQueryClient();
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [acting, setActing] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["all-rentals"],
    queryFn: () => rentalsApi.list(),
  });

  async function handleAction(rental: Rental, action: string) {
    setActing(rental.id);
    setError(null);
    try {
      if (action === "fulfill") await rentalsApi.fulfill(rental.id);
      else if (action === "delivered") await rentalsApi.delivered(rental.id);
      else if (action === "returned") await rentalsApi.returned(rental.id);
      await qc.invalidateQueries({ queryKey: ["all-rentals"] });
    } catch (err) {
      setError((err as Error).message ?? "Action failed");
    } finally {
      setActing(null);
    }
  }

  const actionable = (data ?? []).filter(
    (r: Rental) => r.status in ACTION_MAP
  );
  const others = (data ?? []).filter(
    (r: Rental) => !(r.status in ACTION_MAP)
  );

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <h1 className="text-3xl font-bold mb-2">Rental management</h1>
      <p className="text-neutral-500 mb-8">
        Progress rentals through fulfillment, delivery and return.
      </p>

      {error && (
        <div className="mb-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded p-3">
          {error}
        </div>
      )}

      {isLoading ? (
        <p className="text-neutral-500">Loading…</p>
      ) : !data || data.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center text-neutral-500">
            <Package className="w-12 h-12 mx-auto mb-3 text-neutral-300" />
            No rentals yet.
          </CardContent>
        </Card>
      ) : (
        <>
          {actionable.length > 0 && (
            <>
              <h2 className="text-lg font-semibold mb-3">
                Needs attention ({actionable.length})
              </h2>
              <div className="space-y-3 mb-8">
                {actionable.map((r: Rental) => {
                  const act = ACTION_MAP[r.status];
                  const Icon = act.icon;
                  return (
                    <Card key={r.id} className="border-amber-200">
                      <CardContent className="p-5 flex items-center gap-4">
                        <div className="flex-1 min-w-0">
                          <p className="font-mono text-xs text-neutral-500">
                            {r.reference}
                          </p>
                          <p className="font-semibold mt-0.5">
                            {r.startDate} → {r.endDate}
                          </p>
                          <div className="flex items-center gap-2 mt-2">
                            <Badge className={`border-0 ${STATUS_COLORS[r.status] ?? "bg-neutral-200"}`}>
                              {r.status.replace(/_/g, " ")}
                            </Badge>
                            <span className="text-xs text-neutral-500">
                              {formatSar(r.totalPayableHalalas)}
                            </span>
                          </div>
                        </div>
                        <Button
                          onClick={() => handleAction(r, act.action)}
                          disabled={acting === r.id}
                          className="bg-amber-500 text-neutral-950 hover:bg-amber-400"
                        >
                          <Icon className="w-4 h-4 mr-1.5" />
                          {acting === r.id ? "Processing…" : act.label}
                        </Button>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </>
          )}

          {others.length > 0 && (
            <>
              <h2 className="text-lg font-semibold mb-3">
                All other rentals ({others.length})
              </h2>
              <div className="space-y-3">
                {others.map((r: Rental) => (
                  <Card key={r.id}>
                    <CardContent className="p-5">
                      <div className="flex items-center gap-4">
                        <div className="flex-1 min-w-0">
                          <p className="font-mono text-xs text-neutral-500">
                            {r.reference}
                          </p>
                          <p className="font-semibold mt-0.5">
                            {r.startDate} → {r.endDate}
                          </p>
                          <div className="flex items-center gap-2 mt-2">
                            <Badge className={`border-0 ${STATUS_COLORS[r.status] ?? "bg-neutral-200"}`}>
                              {r.status.replace(/_/g, " ")}
                            </Badge>
                            <span className="text-xs text-neutral-500">
                              {formatSar(r.totalPayableHalalas)}
                            </span>
                          </div>
                        </div>
                        <button
                          onClick={() => setExpandedId(expandedId === r.id ? null : r.id)}
                          className="text-neutral-400 hover:text-neutral-600 p-1"
                        >
                          {expandedId === r.id ? (
                            <ChevronUp className="w-5 h-5" />
                          ) : (
                            <ChevronDown className="w-5 h-5" />
                          )}
                        </button>
                      </div>
                      {expandedId === r.id && (
                        <div className="mt-4 pt-4 border-t grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                          <div>
                            <p className="text-xs text-neutral-500">Duration</p>
                            <p className="font-medium">{r.durationDays} days</p>
                          </div>
                          <div>
                            <p className="text-xs text-neutral-500">Daily rate</p>
                            <p className="font-medium">{formatSar(r.dailyPriceHalalas)}</p>
                          </div>
                          <div>
                            <p className="text-xs text-neutral-500">Commitment</p>
                            <p className="font-medium">
                              {formatSar(r.legalCommitmentHalalas)} ({r.legalCommitmentPct}%)
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-neutral-500">Trust score</p>
                            <p className="font-medium">{r.trustScoreAtBooking ?? "—"}</p>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
