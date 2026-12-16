import React, { useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Calendar,
  CheckCircle,
  Clock,
  AlertCircle,
  Package,
  Shield,
  FileSignature,
  CreditCard,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  rentalsApi,
  legalApi,
  paymentsApi,
  formatSar,
  type Rental,
  type LegalCommitment,
  type SanadRecord,
  type Payment,
} from "@/lib/api";

const STATUS_STEPS = [
  { key: "pending_legal_signing", label: "Sign Contract" },
  { key: "pending_payment", label: "Pay" },
  { key: "confirmed", label: "Confirmed" },
  { key: "out_for_delivery", label: "Shipping" },
  { key: "active", label: "In Use" },
  { key: "closed", label: "Closed" },
];

const STATUS_LABELS: Record<string, string> = {
  pending_risk_review: "Risk Review",
  pending_legal_signing: "Awaiting Signature",
  pending_payment: "Awaiting Payment",
  confirmed: "Confirmed",
  out_for_delivery: "Out for Delivery",
  active: "Active",
  return_in_transit: "Return in Transit",
  under_inspection: "Under Inspection",
  closed: "Closed",
  closed_with_penalty: "Closed (Penalty)",
  in_dispute: "In Dispute",
  enforcement: "Enforcement",
  cancelled: "Cancelled",
};

function statusIndex(status: string): number {
  const idx = STATUS_STEPS.findIndex((s) => s.key === status);
  if (status === "closed_with_penalty" || status === "under_inspection" || status === "return_in_transit") return 5;
  if (status === "cancelled" || status === "in_dispute" || status === "enforcement") return -1;
  return idx;
}

export default function RentalDetail({ id }: { id: number }) {
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const [paying, setPaying] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [showCancel, setShowCancel] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["rental", id],
    queryFn: () => rentalsApi.get(id),
  });

  async function handlePay() {
    setPaying(true);
    setError(null);
    try {
      await paymentsApi.charge(id);
      queryClient.invalidateQueries({ queryKey: ["rental", id] });
      queryClient.invalidateQueries({ queryKey: ["rentals-mine"] });
    } catch (err) {
      setError((err as Error).message ?? "Payment failed");
    } finally {
      setPaying(false);
    }
  }

  async function handleCancel() {
    if (!cancelReason.trim()) return;
    setCancelling(true);
    setError(null);
    try {
      await rentalsApi.cancel(id, cancelReason);
      queryClient.invalidateQueries({ queryKey: ["rental", id] });
      queryClient.invalidateQueries({ queryKey: ["rentals-mine"] });
      setShowCancel(false);
    } catch (err) {
      setError((err as Error).message ?? "Cancellation failed");
    } finally {
      setCancelling(false);
    }
  }

  if (isLoading) {
    return <div className="p-8">Loading…</div>;
  }
  if (!data) {
    return <div className="p-8">Rental not found.</div>;
  }

  const { rental, legal, sanad, payments: pays } = data;
  const currentStep = statusIndex(rental.status);
  const isTerminal = ["cancelled", "closed", "closed_with_penalty", "enforcement"].includes(rental.status);
  const canCancel = ["pending_risk_review", "pending_legal_signing", "pending_payment"].includes(rental.status);

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <button
        onClick={() => navigate("/my-rentals")}
        className="flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-900 mb-6 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" /> Back to My Rentals
      </button>

      <div className="flex items-start justify-between gap-4 flex-wrap mb-8">
        <div>
          <p className="font-mono text-sm text-neutral-500">{rental.reference}</p>
          <h1 className="text-2xl font-bold mt-1">Rental Details</h1>
        </div>
        <Badge
          className={`text-sm px-3 py-1.5 ${
            isTerminal
              ? rental.status === "cancelled"
                ? "bg-neutral-200 text-neutral-600"
                : rental.status === "closed"
                ? "bg-green-100 text-green-700"
                : "bg-red-100 text-red-700"
              : "bg-blue-100 text-blue-700"
          }`}
        >
          {STATUS_LABELS[rental.status] ?? rental.status.replace(/_/g, " ")}
        </Badge>
      </div>

      {/* Progress tracker */}
      {!isTerminal && rental.status !== "in_dispute" && (
        <div className="mb-8">
          <div className="flex items-center gap-1">
            {STATUS_STEPS.map((step, i) => {
              const done = i <= currentStep;
              const isCurrent = i === currentStep;
              return (
                <React.Fragment key={step.key}>
                  <div className="flex flex-col items-center flex-1">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                        done
                          ? "bg-amber-500 text-neutral-950"
                          : "bg-neutral-200 text-neutral-500"
                      } ${isCurrent ? "ring-2 ring-amber-300 ring-offset-2" : ""}`}
                    >
                      {done ? <CheckCircle className="w-4 h-4" /> : i + 1}
                    </div>
                    <p className={`text-[11px] mt-1.5 text-center ${done ? "text-amber-700 font-medium" : "text-neutral-400"}`}>
                      {step.label}
                    </p>
                  </div>
                  {i < STATUS_STEPS.length - 1 && (
                    <div className={`h-0.5 flex-1 mt-[-18px] ${i < currentStep ? "bg-amber-500" : "bg-neutral-200"}`} />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        {/* Rental summary */}
        <Card>
          <CardContent className="p-6">
            <h2 className="font-semibold flex items-center gap-2 mb-4">
              <Calendar className="w-4 h-4" /> Rental Summary
            </h2>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between">
                <dt className="text-neutral-500">Period</dt>
                <dd className="font-medium">{rental.startDate} → {rental.endDate}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-neutral-500">Duration</dt>
                <dd>{rental.durationDays} days</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-neutral-500">Daily rate</dt>
                <dd>{formatSar(rental.dailyPriceHalalas)}</dd>
              </div>
              <div className="border-t pt-3 flex justify-between">
                <dt className="text-neutral-500">Subtotal</dt>
                <dd>{formatSar(rental.rentalSubtotalHalalas)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-neutral-500">Platform fee</dt>
                <dd>{formatSar(rental.platformFeeHalalas)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-neutral-500">VAT 15%</dt>
                <dd>{formatSar(rental.vatHalalas)}</dd>
              </div>
              <div className="border-t pt-3 flex justify-between font-bold text-base">
                <dt>Total</dt>
                <dd>{formatSar(rental.totalPayableHalalas)}</dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        {/* Legal & Sanad */}
        <Card>
          <CardContent className="p-6">
            <h2 className="font-semibold flex items-center gap-2 mb-4">
              <FileSignature className="w-4 h-4" /> Legal Commitment
            </h2>
            {legal ? (
              <dl className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <dt className="text-neutral-500">Status</dt>
                  <dd>
                    <Badge variant="outline" className="capitalize">
                      {legal.status.replace(/_/g, " ")}
                    </Badge>
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-neutral-500">Commitment</dt>
                  <dd className="font-medium">
                    {formatSar(legal.commitmentHalalas)} ({legal.commitmentPct}%)
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-neutral-500">Version</dt>
                  <dd className="font-mono text-xs">{legal.contractVersion}</dd>
                </div>
                {legal.signedAt && (
                  <div className="flex justify-between">
                    <dt className="text-neutral-500">Signed</dt>
                    <dd>{new Date(legal.signedAt).toLocaleString()}</dd>
                  </div>
                )}

                {rental.status === "pending_legal_signing" && (
                  <div className="pt-3">
                    <Button
                      onClick={() => navigate(`/legal/${legal.id}`)}
                      className="w-full bg-amber-500 text-neutral-950 hover:bg-amber-400"
                    >
                      <FileSignature className="w-4 h-4 mr-2" />
                      Review & Sign Contract
                    </Button>
                  </div>
                )}
              </dl>
            ) : (
              <p className="text-sm text-neutral-500">No legal commitment yet.</p>
            )}

            {sanad && (
              <div className="mt-6 pt-4 border-t">
                <h3 className="font-semibold flex items-center gap-2 mb-3 text-sm">
                  <Shield className="w-4 h-4" /> Nafith Sanad
                </h3>
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-neutral-500">Status</dt>
                    <dd>
                      <Badge variant="outline" className="capitalize">
                        {sanad.status.replace(/_/g, " ")}
                      </Badge>
                    </dd>
                  </div>
                  {sanad.nafithReference && (
                    <div className="flex justify-between">
                      <dt className="text-neutral-500">Reference</dt>
                      <dd className="font-mono text-xs">{sanad.nafithReference}</dd>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <dt className="text-neutral-500">Amount</dt>
                    <dd className="font-medium">{formatSar(sanad.principalHalalas)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-neutral-500">Maturity</dt>
                    <dd>{sanad.maturityDate}</dd>
                  </div>
                </dl>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Payments */}
      {pays && pays.length > 0 && (
        <Card className="mt-6">
          <CardContent className="p-6">
            <h2 className="font-semibold flex items-center gap-2 mb-4">
              <CreditCard className="w-4 h-4" /> Payments
            </h2>
            <div className="space-y-3">
              {pays.map((p: Payment) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between p-3 bg-neutral-50 rounded-lg text-sm"
                >
                  <div>
                    <p className="font-medium capitalize">{p.type}</p>
                    <p className="text-xs text-neutral-500">
                      {p.gateway} · {new Date(p.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">{formatSar(p.amountHalalas)}</p>
                    <Badge
                      variant="outline"
                      className={
                        p.status === "captured"
                          ? "text-green-700 border-green-300"
                          : "text-amber-700 border-amber-300"
                      }
                    >
                      {p.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Actions */}
      {error && (
        <div className="mt-6 text-sm text-red-700 bg-red-50 border border-red-200 rounded p-3 flex gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          {error}
        </div>
      )}

      <div className="mt-6 flex gap-3 flex-wrap">
        {rental.status === "pending_payment" && (
          <Button
            onClick={handlePay}
            disabled={paying}
            className="bg-amber-500 text-neutral-950 hover:bg-amber-400"
          >
            <CreditCard className="w-4 h-4 mr-2" />
            {paying ? "Processing…" : `Pay ${formatSar(rental.totalPayableHalalas)}`}
          </Button>
        )}

        {canCancel && !showCancel && (
          <Button
            variant="outline"
            onClick={() => setShowCancel(true)}
            className="text-red-600 border-red-200 hover:bg-red-50"
          >
            <XCircle className="w-4 h-4 mr-2" />
            Cancel Rental
          </Button>
        )}
      </div>

      {showCancel && (
        <Card className="mt-4 border-red-200 bg-red-50/30">
          <CardContent className="p-4">
            <Label className="text-sm">Reason for cancellation</Label>
            <Input
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Please provide a reason…"
              className="mt-2"
            />
            <div className="flex gap-2 mt-3">
              <Button
                onClick={handleCancel}
                disabled={cancelling || !cancelReason.trim()}
                variant="destructive"
                size="sm"
              >
                {cancelling ? "Cancelling…" : "Confirm Cancel"}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowCancel(false)}
              >
                Keep Rental
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
