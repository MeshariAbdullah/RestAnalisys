import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle,
  Truck,
  Package,
  RotateCcw,
  Clock,
  AlertCircle,
  Shield,
  XCircle,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { rentalsApi, formatSar, type Rental } from "@/lib/api";
import Layout from "@/components/Layout";

const STATUS_CONFIG: Record<
  string,
  { color: string; icon: React.ComponentType<{ className?: string }>; label: string }
> = {
  pending_risk_review: { color: "bg-neutral-200 text-neutral-700", icon: Clock, label: "Risk review" },
  pending_legal_signing: { color: "bg-amber-100 text-amber-800", icon: Clock, label: "Awaiting signature" },
  pending_payment: { color: "bg-amber-100 text-amber-800", icon: Clock, label: "Awaiting payment" },
  confirmed: { color: "bg-blue-100 text-blue-700", icon: CheckCircle, label: "Confirmed" },
  out_for_delivery: { color: "bg-indigo-100 text-indigo-700", icon: Truck, label: "Out for delivery" },
  active: { color: "bg-green-100 text-green-700", icon: Package, label: "Active (with renter)" },
  return_in_transit: { color: "bg-indigo-100 text-indigo-700", icon: RotateCcw, label: "Return in transit" },
  under_inspection: { color: "bg-amber-100 text-amber-800", icon: Shield, label: "Under inspection" },
  closed: { color: "bg-neutral-200 text-neutral-700", icon: CheckCircle, label: "Closed" },
  closed_with_penalty: { color: "bg-red-100 text-red-700", icon: AlertCircle, label: "Closed (penalty)" },
  in_dispute: { color: "bg-red-100 text-red-700", icon: AlertCircle, label: "In dispute" },
  enforcement: { color: "bg-red-100 text-red-700", icon: XCircle, label: "Enforcement" },
  cancelled: { color: "bg-neutral-200 text-neutral-600", icon: XCircle, label: "Cancelled" },
};

const TERMINAL_STATUSES = new Set(["closed", "closed_with_penalty", "cancelled"]);

type CloseOutcome = "clean" | "penalty" | "major_damage" | "loss";

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.pending_risk_review;
  const Icon = cfg.icon;
  return (
    <Badge className={`${cfg.color} hover:${cfg.color} border-0`}>
      <Icon className="w-3 h-3 mr-1" />
      {cfg.label}
    </Badge>
  );
}

function RentalActionCard({ rental }: { rental: Rental }) {
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [closeOutcome, setCloseOutcome] = useState<CloseOutcome | "">("");
  const [penaltySar, setPenaltySar] = useState("");

  function onSuccess(msg: string) {
    setFeedback({ type: "success", message: msg });
    queryClient.invalidateQueries({ queryKey: ["ops-rentals"] });
  }

  function onError(err: unknown) {
    setFeedback({ type: "error", message: (err as Error).message ?? "Action failed" });
  }

  const fulfillMut = useMutation({
    mutationFn: () => rentalsApi.fulfill(rental.id),
    onSuccess: () => onSuccess("Rental marked as fulfilled — shipment scheduled."),
    onError,
  });

  const deliveredMut = useMutation({
    mutationFn: () => rentalsApi.delivered(rental.id),
    onSuccess: () => onSuccess("Rental marked as delivered to renter."),
    onError,
  });

  const returnedMut = useMutation({
    mutationFn: () => rentalsApi.returned(rental.id),
    onSuccess: () => onSuccess("Rental marked as returned — sent to inspection."),
    onError,
  });

  const closeMut = useMutation({
    mutationFn: (vars: { outcome: CloseOutcome; penaltyHalalas?: number }) =>
      rentalsApi.close(rental.id, vars.outcome, vars.penaltyHalalas),
    onSuccess: () => onSuccess("Rental closed."),
    onError,
  });

  const busy =
    fulfillMut.isPending || deliveredMut.isPending || returnedMut.isPending || closeMut.isPending;

  function handleClose() {
    if (!closeOutcome) return;
    const penaltyHalalas =
      closeOutcome === "penalty" && penaltySar
        ? Math.round(parseFloat(penaltySar) * 100)
        : undefined;
    closeMut.mutate({ outcome: closeOutcome as CloseOutcome, penaltyHalalas });
  }

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-start justify-between gap-6 flex-wrap">
          <div className="flex-1 min-w-0">
            <p className="font-mono text-xs text-neutral-500">{rental.reference}</p>
            <p className="font-semibold mt-1">
              {rental.startDate} &rarr; {rental.endDate}{" "}
              <span className="text-neutral-500 font-normal">({rental.durationDays} days)</span>
            </p>
            <div className="mt-2">
              <StatusBadge status={rental.status} />
            </div>
          </div>
          <div className="text-right shrink-0">
            <p className="text-xs text-neutral-500 uppercase">Total</p>
            <p className="font-bold text-lg">{formatSar(rental.totalPayableHalalas)}</p>
          </div>
        </div>

        {/* Action area */}
        <div className="mt-4 pt-4 border-t border-neutral-200">
          {rental.status === "confirmed" && (
            <Button
              onClick={() => fulfillMut.mutate()}
              disabled={busy}
              className="bg-blue-600 hover:bg-blue-500 text-white"
            >
              <Truck className="w-4 h-4 mr-1.5" />
              {fulfillMut.isPending ? "Processing..." : "Mark Fulfilled"}
            </Button>
          )}

          {rental.status === "out_for_delivery" && (
            <Button
              onClick={() => deliveredMut.mutate()}
              disabled={busy}
              className="bg-green-600 hover:bg-green-500 text-white"
            >
              <Package className="w-4 h-4 mr-1.5" />
              {deliveredMut.isPending ? "Processing..." : "Mark Delivered"}
            </Button>
          )}

          {(rental.status === "active" || rental.status === "return_in_transit") && (
            <Button
              onClick={() => returnedMut.mutate()}
              disabled={busy}
              className="bg-indigo-600 hover:bg-indigo-500 text-white"
            >
              <RotateCcw className="w-4 h-4 mr-1.5" />
              {returnedMut.isPending ? "Processing..." : "Mark Returned"}
            </Button>
          )}

          {rental.status === "under_inspection" && (
            <div className="space-y-3">
              <p className="text-sm font-medium text-neutral-700">Close rental</p>
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="w-48">
                  <Label className="text-xs">Outcome</Label>
                  <Select
                    value={closeOutcome}
                    onValueChange={(v) => setCloseOutcome(v as CloseOutcome)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select outcome" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="clean">Clean</SelectItem>
                      <SelectItem value="penalty">Penalty</SelectItem>
                      <SelectItem value="major_damage">Major damage</SelectItem>
                      <SelectItem value="loss">Loss</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {closeOutcome === "penalty" && (
                  <div className="w-40">
                    <Label className="text-xs">Penalty (SAR)</Label>
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={penaltySar}
                      onChange={(e) => setPenaltySar(e.target.value)}
                      placeholder="0.00"
                    />
                  </div>
                )}
                <div className="flex items-end">
                  <Button
                    onClick={handleClose}
                    disabled={busy || !closeOutcome}
                    className={
                      closeOutcome === "clean"
                        ? "bg-green-600 hover:bg-green-500 text-white"
                        : "bg-red-600 hover:bg-red-500 text-white"
                    }
                  >
                    {closeMut.isPending ? "Closing..." : "Close Rental"}
                  </Button>
                </div>
              </div>
            </div>
          )}

          {!["confirmed", "out_for_delivery", "active", "return_in_transit", "under_inspection"].includes(
            rental.status
          ) && (
            <p className="text-sm text-neutral-500">No actions available for this status.</p>
          )}
        </div>

        {feedback && (
          <div
            className={`mt-3 text-sm rounded p-2.5 ${
              feedback.type === "success"
                ? "bg-green-50 text-green-700 border border-green-200"
                : "bg-red-50 text-red-700 border border-red-200"
            }`}
          >
            {feedback.message}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function RentalManagement() {
  const { data, isLoading } = useQuery({
    queryKey: ["ops-rentals"],
    queryFn: () => rentalsApi.list(),
    refetchInterval: 15000,
  });

  const activeRentals = (data ?? []).filter((r) => !TERMINAL_STATUSES.has(r.status));
  const closedRentals = (data ?? []).filter((r) => TERMINAL_STATUSES.has(r.status));

  return (
    <Layout>
      <div className="p-8 max-w-5xl mx-auto">
        <h1 className="text-3xl font-bold mb-2">Rental actions</h1>
        <p className="text-neutral-500 mb-8">
          Progress rentals through their lifecycle — fulfill, deliver, return, and close.
        </p>

        {isLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-40 rounded-xl bg-neutral-100 animate-pulse" />
            ))}
          </div>
        ) : activeRentals.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center text-neutral-500">
              <CheckCircle className="w-12 h-12 mx-auto mb-3 text-neutral-300" />
              <p>No active rentals requiring action.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {activeRentals.map((rental) => (
              <RentalActionCard key={rental.id} rental={rental} />
            ))}
          </div>
        )}

        {closedRentals.length > 0 && (
          <>
            <h2 className="text-xl font-bold mt-10 mb-4 text-neutral-600">
              Recently closed ({closedRentals.length})
            </h2>
            <div className="space-y-3 opacity-70">
              {closedRentals.slice(0, 10).map((rental) => (
                <Card key={rental.id}>
                  <CardContent className="p-4 flex items-center justify-between">
                    <div>
                      <p className="font-mono text-xs text-neutral-500">{rental.reference}</p>
                      <StatusBadge status={rental.status} />
                    </div>
                    <p className="text-sm text-neutral-500">{formatSar(rental.totalPayableHalalas)}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}
