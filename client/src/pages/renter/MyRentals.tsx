import React, { useState } from "react";
import { Link } from "wouter";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Package,
  CheckCircle,
  Clock,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  FileSignature,
  CreditCard,
  Truck,
  Shield,
  XCircle,
  Gavel,
  ArrowRight,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  rentalsApi,
  paymentsApi,
  formatSar,
  type Rental,
  type LegalCommitment,
  type SanadRecord,
  type Payment,
} from "@/lib/api";

const STATUS_META: Record<string, { color: string; icon: typeof Clock; label: string }> = {
  pending_risk_review: { color: "bg-amber-100 text-amber-800", icon: Clock, label: "Risk review" },
  pending_legal_signing: { color: "bg-amber-100 text-amber-800", icon: FileSignature, label: "Awaiting signature" },
  pending_payment: { color: "bg-amber-100 text-amber-800", icon: CreditCard, label: "Awaiting payment" },
  confirmed: { color: "bg-blue-100 text-blue-700", icon: CheckCircle, label: "Confirmed" },
  out_for_delivery: { color: "bg-blue-100 text-blue-700", icon: Truck, label: "Out for delivery" },
  active: { color: "bg-green-100 text-green-700", icon: CheckCircle, label: "Active" },
  return_in_transit: { color: "bg-blue-100 text-blue-700", icon: Truck, label: "Return in transit" },
  under_inspection: { color: "bg-amber-100 text-amber-800", icon: Clock, label: "Under inspection" },
  closed: { color: "bg-green-100 text-green-700", icon: CheckCircle, label: "Closed" },
  closed_with_penalty: { color: "bg-red-100 text-red-700", icon: AlertCircle, label: "Closed (penalty)" },
  in_dispute: { color: "bg-red-100 text-red-700", icon: Gavel, label: "In dispute" },
  enforcement: { color: "bg-red-100 text-red-700", icon: AlertCircle, label: "Enforcement" },
  cancelled: { color: "bg-neutral-200 text-neutral-600", icon: XCircle, label: "Cancelled" },
};

const LIFECYCLE_STEPS = [
  { key: "pending_risk_review", label: "Review" },
  { key: "pending_legal_signing", label: "Sign" },
  { key: "pending_payment", label: "Pay" },
  { key: "confirmed", label: "Confirmed" },
  { key: "out_for_delivery", label: "Shipping" },
  { key: "active", label: "Active" },
  { key: "return_in_transit", label: "Returning" },
  { key: "under_inspection", label: "Inspection" },
  { key: "closed", label: "Closed" },
];

const TERMINAL_STATUSES = new Set(["closed", "closed_with_penalty", "in_dispute", "enforcement", "cancelled"]);
const CANCELLABLE = new Set(["pending_risk_review", "pending_legal_signing", "pending_payment"]);

function stepIndex(status: string): number {
  if (status === "closed_with_penalty" || status === "in_dispute" || status === "enforcement") return 8;
  if (status === "cancelled") return -1;
  const idx = LIFECYCLE_STEPS.findIndex((s) => s.key === status);
  return idx >= 0 ? idx : 0;
}

function StatusBadge({ status }: { status: string }) {
  const meta = STATUS_META[status] ?? { color: "bg-neutral-200 text-neutral-700", icon: Clock, label: status };
  const Icon = meta.icon;
  return (
    <Badge className={`${meta.color} hover:${meta.color} border-0`}>
      <Icon className="w-3 h-3 mr-1" />
      {meta.label}
    </Badge>
  );
}

function LifecycleTimeline({ status }: { status: string }) {
  const current = stepIndex(status);
  const isCancelled = status === "cancelled";

  return (
    <div className="flex items-center gap-0 overflow-x-auto py-2">
      {LIFECYCLE_STEPS.map((step, i) => {
        const done = !isCancelled && i < current;
        const active = !isCancelled && i === current;
        const isTerminal = active && TERMINAL_STATUSES.has(status);
        return (
          <React.Fragment key={step.key}>
            {i > 0 && (
              <div
                className={`h-0.5 flex-1 min-w-3 ${
                  done ? "bg-amber-500" : "bg-neutral-200"
                }`}
              />
            )}
            <div className="flex flex-col items-center shrink-0">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                  done
                    ? "bg-amber-500 text-white"
                    : active
                    ? isTerminal
                      ? "bg-green-500 text-white ring-2 ring-green-200"
                      : "bg-amber-500 text-white ring-2 ring-amber-200"
                    : "bg-neutral-100 text-neutral-400"
                }`}
              >
                {done ? (
                  <CheckCircle className="w-4 h-4" />
                ) : (
                  i + 1
                )}
              </div>
              <span
                className={`text-[10px] mt-1 whitespace-nowrap ${
                  done || active ? "text-neutral-700 font-medium" : "text-neutral-400"
                }`}
              >
                {step.label}
              </span>
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
}

function RentalDetail({ rentalId, status }: { rentalId: number; status: string }) {
  const queryClient = useQueryClient();
  const [paying, setPaying] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["rental-detail", rentalId],
    queryFn: () => rentalsApi.get(rentalId),
  });

  async function handlePay() {
    setPaying(true);
    setError(null);
    try {
      await paymentsApi.charge(rentalId);
      queryClient.invalidateQueries({ queryKey: ["rental-detail", rentalId] });
      queryClient.invalidateQueries({ queryKey: ["rentals-mine"] });
    } catch (err) {
      setError((err as Error).message ?? "Payment failed");
    } finally {
      setPaying(false);
    }
  }

  async function handleCancel() {
    setCancelling(true);
    setError(null);
    try {
      await rentalsApi.cancel(rentalId, "Cancelled by renter");
      queryClient.invalidateQueries({ queryKey: ["rental-detail", rentalId] });
      queryClient.invalidateQueries({ queryKey: ["rentals-mine"] });
    } catch (err) {
      setError((err as Error).message ?? "Cancel failed");
    } finally {
      setCancelling(false);
    }
  }

  if (isLoading) {
    return (
      <div className="mt-4 pt-4 border-t border-neutral-100 space-y-3">
        <div className="h-10 rounded bg-neutral-100 animate-pulse" />
        <div className="h-24 rounded bg-neutral-100 animate-pulse" />
      </div>
    );
  }

  if (!data) return null;

  const { legal, sanad, payments: pays } = data;

  return (
    <div className="mt-4 pt-4 border-t border-neutral-100 space-y-5">
      {/* Timeline */}
      <div>
        <p className="text-xs font-medium text-neutral-500 uppercase mb-2">Rental progress</p>
        <LifecycleTimeline status={status} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Legal commitment */}
        <div className="rounded-lg border border-neutral-100 p-4">
          <div className="flex items-center gap-2 text-sm font-medium text-neutral-700 mb-3">
            <FileSignature className="w-4 h-4 text-amber-500" />
            Legal commitment
          </div>
          {legal ? (
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span className="text-neutral-500">Amount</span>
                <span className="font-semibold">{formatSar(legal.commitmentHalalas)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Percentage</span>
                <span>{legal.commitmentPct}% of value</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Status</span>
                <Badge variant="outline" className="text-xs">
                  {legal.status.replace(/_/g, " ")}
                </Badge>
              </div>
              {legal.signedAt && (
                <div className="flex justify-between">
                  <span className="text-neutral-500">Signed</span>
                  <span className="text-xs">{new Date(legal.signedAt).toLocaleDateString()}</span>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-neutral-400">Not yet created</p>
          )}
        </div>

        {/* Sanad */}
        <div className="rounded-lg border border-neutral-100 p-4">
          <div className="flex items-center gap-2 text-sm font-medium text-neutral-700 mb-3">
            <Shield className="w-4 h-4 text-amber-500" />
            Sanad (promissory note)
          </div>
          {sanad ? (
            <div className="space-y-1.5 text-sm">
              {sanad.nafithReference && (
                <div className="flex justify-between">
                  <span className="text-neutral-500">Nafith ref</span>
                  <span className="font-mono text-xs">{sanad.nafithReference}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-neutral-500">Principal</span>
                <span className="font-semibold">{formatSar(sanad.principalHalalas)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Status</span>
                <Badge variant="outline" className="text-xs">
                  {sanad.status.replace(/_/g, " ")}
                </Badge>
              </div>
              {sanad.maturityDate && (
                <div className="flex justify-between">
                  <span className="text-neutral-500">Maturity</span>
                  <span className="text-xs">{sanad.maturityDate}</span>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-neutral-400">Not yet issued</p>
          )}
        </div>

        {/* Payments */}
        <div className="rounded-lg border border-neutral-100 p-4">
          <div className="flex items-center gap-2 text-sm font-medium text-neutral-700 mb-3">
            <CreditCard className="w-4 h-4 text-amber-500" />
            Payments
          </div>
          {pays && pays.length > 0 ? (
            <div className="space-y-2">
              {pays.map((p: Payment) => (
                <div key={p.id} className="flex justify-between text-sm">
                  <div>
                    <span className="text-neutral-500 capitalize">{p.type.replace(/_/g, " ")}</span>
                    {p.invoiceNumber && (
                      <span className="text-[10px] text-neutral-400 ml-1">#{p.invoiceNumber}</span>
                    )}
                  </div>
                  <div className="text-right">
                    <span className="font-semibold">{formatSar(p.amountHalalas)}</span>
                    <Badge
                      variant="outline"
                      className={`ml-2 text-[10px] ${
                        p.status === "captured"
                          ? "border-green-200 text-green-700"
                          : p.status === "failed"
                          ? "border-red-200 text-red-700"
                          : ""
                      }`}
                    >
                      {p.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-neutral-400">No payments yet</p>
          )}
        </div>
      </div>

      {/* Actions */}
      {(status === "pending_legal_signing" || status === "pending_payment" || CANCELLABLE.has(status)) && (
        <div className="flex flex-wrap gap-3 pt-2">
          {status === "pending_legal_signing" && legal && (
            <Link href={`/legal/${legal.id}`}>
              <Button className="bg-amber-500 text-neutral-950 hover:bg-amber-400">
                <FileSignature className="w-4 h-4 mr-1.5" />
                Sign contract
                <ArrowRight className="w-4 h-4 ml-1.5" />
              </Button>
            </Link>
          )}
          {status === "pending_payment" && (
            <Button
              onClick={handlePay}
              disabled={paying}
              className="bg-amber-500 text-neutral-950 hover:bg-amber-400"
            >
              <CreditCard className="w-4 h-4 mr-1.5" />
              {paying ? "Processing…" : "Pay now"}
            </Button>
          )}
          {CANCELLABLE.has(status) && (
            <Button
              onClick={handleCancel}
              disabled={cancelling}
              variant="outline"
              className="border-red-200 text-red-700 hover:bg-red-50"
            >
              <XCircle className="w-4 h-4 mr-1.5" />
              {cancelling ? "Cancelling…" : "Cancel rental"}
            </Button>
          )}
        </div>
      )}

      {error && (
        <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded p-2.5">
          {error}
        </div>
      )}
    </div>
  );
}

export default function MyRentals() {
  const [expanded, setExpanded] = useState<number | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["rentals-mine"],
    queryFn: () => rentalsApi.mine(),
  });

  function toggle(id: number) {
    setExpanded((prev) => (prev === id ? null : id));
  }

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
          {data.map((r: Rental) => {
            const isOpen = expanded === r.id;
            return (
              <Card key={r.id} className={isOpen ? "ring-1 ring-amber-200" : ""}>
                <CardContent className="p-6">
                  <button
                    onClick={() => toggle(r.id)}
                    className="w-full text-left"
                  >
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
                      <div className="flex items-start gap-4">
                        <div className="text-right">
                          <p className="text-xs text-neutral-500 uppercase">Total</p>
                          <p className="font-bold text-lg">
                            {formatSar(r.totalPayableHalalas)}
                          </p>
                          <p className="text-[11px] text-neutral-500 mt-1">
                            Commitment {formatSar(r.legalCommitmentHalalas)} (
                            {r.legalCommitmentPct}%)
                          </p>
                        </div>
                        <div className="pt-1">
                          {isOpen ? (
                            <ChevronUp className="w-5 h-5 text-neutral-400" />
                          ) : (
                            <ChevronDown className="w-5 h-5 text-neutral-400" />
                          )}
                        </div>
                      </div>
                    </div>
                  </button>

                  {isOpen && <RentalDetail rentalId={r.id} status={r.status} />}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
