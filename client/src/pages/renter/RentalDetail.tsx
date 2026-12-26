import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import {
  ArrowLeft,
  CheckCircle,
  Clock,
  AlertCircle,
  Package,
  Shield,
  FileText,
  CreditCard,
  Gavel,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  rentalsApi,
  formatSar,
  type Rental,
  type LegalCommitment,
  type SanadRecord,
  type Payment,
} from "@/lib/api";

const STATUS_META: Record<
  string,
  { color: string; icon: typeof Clock; label?: string }
> = {
  pending_risk_review: { color: "bg-amber-100 text-amber-800", icon: Clock },
  pending_legal_signing: { color: "bg-amber-100 text-amber-800", icon: FileText },
  pending_payment: { color: "bg-amber-100 text-amber-800", icon: CreditCard },
  confirmed: { color: "bg-blue-100 text-blue-700", icon: CheckCircle },
  out_for_delivery: { color: "bg-blue-100 text-blue-700", icon: Package },
  active: { color: "bg-green-100 text-green-700", icon: CheckCircle, label: "In use" },
  return_in_transit: { color: "bg-blue-100 text-blue-700", icon: Package },
  under_inspection: { color: "bg-amber-100 text-amber-800", icon: Clock },
  closed: { color: "bg-green-100 text-green-700", icon: CheckCircle, label: "Closed (clean)" },
  closed_with_penalty: { color: "bg-red-100 text-red-700", icon: AlertCircle },
  in_dispute: { color: "bg-red-100 text-red-700", icon: AlertCircle },
  enforcement: { color: "bg-red-100 text-red-700", icon: Gavel },
  cancelled: { color: "bg-neutral-200 text-neutral-600", icon: XCircle },
};

const LIFECYCLE_STEPS = [
  { key: "pending_legal_signing", label: "Sign contract" },
  { key: "pending_payment", label: "Payment" },
  { key: "confirmed", label: "Confirmed" },
  { key: "out_for_delivery", label: "Shipping" },
  { key: "active", label: "In use" },
  { key: "under_inspection", label: "Inspection" },
  { key: "closed", label: "Closed" },
];

const CANCELLABLE = ["pending_risk_review", "pending_legal_signing", "pending_payment"];

function StatusBadge({ status }: { status: string }) {
  const meta = STATUS_META[status] ?? { color: "bg-neutral-200 text-neutral-700", icon: Clock };
  const Icon = meta.icon;
  return (
    <Badge className={`${meta.color} hover:${meta.color} border-0 text-sm px-3 py-1`}>
      <Icon className="w-3.5 h-3.5 mr-1.5" />
      {meta.label ?? status.replace(/_/g, " ")}
    </Badge>
  );
}

function stepIndex(status: string): number {
  if (status === "cancelled") return -1;
  const terminal = ["closed", "closed_with_penalty", "in_dispute", "enforcement"];
  if (terminal.includes(status)) return LIFECYCLE_STEPS.length - 1;
  const idx = LIFECYCLE_STEPS.findIndex((s) => s.key === status);
  return idx >= 0 ? idx : 0;
}

export default function RentalDetail({ id }: { id: number }) {
  const [, navigate] = useLocation();
  const qc = useQueryClient();
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["rental", id],
    queryFn: () => rentalsApi.get(id),
  });

  async function handleCancel() {
    setCancelling(true);
    setCancelError(null);
    try {
      await rentalsApi.cancel(id, "Cancelled by renter");
      await qc.invalidateQueries({ queryKey: ["rental", id] });
      await qc.invalidateQueries({ queryKey: ["rentals-mine"] });
    } catch (err) {
      setCancelError((err as Error).message ?? "Failed to cancel");
    } finally {
      setCancelling(false);
    }
  }

  if (isLoading) {
    return (
      <div className="p-8 max-w-5xl mx-auto space-y-4">
        <div className="h-8 w-48 bg-neutral-100 rounded animate-pulse" />
        <div className="h-64 bg-neutral-100 rounded-xl animate-pulse" />
        <div className="grid md:grid-cols-2 gap-4">
          <div className="h-48 bg-neutral-100 rounded-xl animate-pulse" />
          <div className="h-48 bg-neutral-100 rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="p-8 max-w-5xl mx-auto">
        <Button variant="ghost" onClick={() => navigate("/my-rentals")} className="mb-4">
          <ArrowLeft className="w-4 h-4 mr-2" /> Back to rentals
        </Button>
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-8 text-center">
            <AlertCircle className="w-10 h-10 mx-auto mb-3 text-red-400" />
            <p className="font-semibold text-red-800">Failed to load rental</p>
            <p className="text-sm text-red-600 mt-1">
              {(error as Error)?.message ?? "Something went wrong."}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!data) return null;

  const { rental, legal, sanad, payments } = data;
  const currentStep = stepIndex(rental.status);
  const isCancellable = CANCELLABLE.includes(rental.status);

  return (
    <div className="p-8 max-w-5xl mx-auto">
      {/* Back + header */}
      <Button variant="ghost" onClick={() => navigate("/my-rentals")} className="mb-4 -ml-2">
        <ArrowLeft className="w-4 h-4 mr-2" /> My rentals
      </Button>

      <div className="flex items-start justify-between gap-4 flex-wrap mb-8">
        <div>
          <p className="font-mono text-xs text-neutral-500">{rental.reference}</p>
          <h1 className="text-3xl font-bold mt-1">
            {rental.startDate} &rarr; {rental.endDate}
          </h1>
          <p className="text-neutral-500 mt-1">{rental.durationDays} days</p>
        </div>
        <StatusBadge status={rental.status} />
      </div>

      {/* Lifecycle tracker */}
      {rental.status !== "cancelled" && (
        <div className="mb-8 overflow-x-auto">
          <div className="flex items-center gap-0 min-w-[600px]">
            {LIFECYCLE_STEPS.map((step, i) => {
              const done = i <= currentStep;
              const isCurrent = i === currentStep;
              return (
                <React.Fragment key={step.key}>
                  <div className="flex flex-col items-center flex-shrink-0">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 ${
                        done
                          ? isCurrent
                            ? "bg-amber-500 border-amber-500 text-white"
                            : "bg-green-500 border-green-500 text-white"
                          : "bg-white border-neutral-300 text-neutral-400"
                      }`}
                    >
                      {done && !isCurrent ? (
                        <CheckCircle className="w-4 h-4" />
                      ) : (
                        i + 1
                      )}
                    </div>
                    <span
                      className={`text-[11px] mt-1.5 whitespace-nowrap ${
                        isCurrent ? "font-semibold text-amber-700" : done ? "text-green-700" : "text-neutral-400"
                      }`}
                    >
                      {step.label}
                    </span>
                  </div>
                  {i < LIFECYCLE_STEPS.length - 1 && (
                    <div
                      className={`flex-1 h-0.5 mx-1 mt-[-18px] ${
                        i < currentStep ? "bg-green-400" : "bg-neutral-200"
                      }`}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        {/* Pricing breakdown */}
        <Card>
          <CardContent className="p-6">
            <h2 className="text-sm font-semibold mb-4 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-amber-500" /> Pricing
            </h2>
            <div className="space-y-2 text-sm">
              <Row
                label={`${formatSar(rental.dailyPriceHalalas)} x ${rental.durationDays} days`}
                value={formatSar(rental.rentalSubtotalHalalas)}
              />
              <Row label="Platform fee" value={formatSar(rental.platformFeeHalalas)} />
              <Row label="VAT 15%" value={formatSar(rental.vatHalalas)} />
              <div className="flex justify-between font-bold pt-2 border-t">
                <span>Total</span>
                <span>{formatSar(rental.totalPayableHalalas)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Legal commitment */}
        <Card>
          <CardContent className="p-6">
            <h2 className="text-sm font-semibold mb-4 flex items-center gap-2">
              <Shield className="w-4 h-4 text-amber-500" /> Legal commitment
            </h2>
            {legal ? (
              <div className="space-y-2 text-sm">
                <Row label="Status" value={legal.status.replace(/_/g, " ")} />
                <Row label="Commitment" value={formatSar(legal.commitmentHalalas)} />
                <Row label="Percentage" value={`${legal.commitmentPct}% of evaluated value`} />
                <Row label="Contract" value={legal.contractVersion} />
                {legal.signedAt && (
                  <Row label="Signed" value={new Date(legal.signedAt).toLocaleDateString()} />
                )}
                {legal.clausesJson?.length > 0 && (
                  <div className="pt-2 border-t mt-2">
                    <p className="text-xs text-neutral-500 mb-1">
                      {legal.clausesJson.length} clauses
                    </p>
                    <ul className="text-xs text-neutral-600 space-y-0.5">
                      {legal.clausesJson.slice(0, 4).map((c) => (
                        <li key={c.id}>- {c.titleEn}</li>
                      ))}
                      {legal.clausesJson.length > 4 && (
                        <li className="text-neutral-400">
                          + {legal.clausesJson.length - 4} more
                        </li>
                      )}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-neutral-500">No legal commitment yet.</p>
            )}
          </CardContent>
        </Card>

        {/* Sanad */}
        <Card>
          <CardContent className="p-6">
            <h2 className="text-sm font-semibold mb-4 flex items-center gap-2">
              <Gavel className="w-4 h-4 text-amber-500" /> Nafith Sanad
            </h2>
            {sanad ? (
              <div className="space-y-2 text-sm">
                <Row label="Status" value={sanad.status.replace(/_/g, " ")} />
                {sanad.nafithReference && (
                  <Row label="Reference" value={sanad.nafithReference} />
                )}
                <Row label="Principal" value={formatSar(sanad.principalHalalas)} />
                <Row label="Due" value={formatSar(sanad.dueHalalas)} />
                {sanad.maturityDate && (
                  <Row label="Maturity" value={sanad.maturityDate} />
                )}
                {sanad.executionCaseNumber && (
                  <Row label="Execution case" value={sanad.executionCaseNumber} />
                )}
              </div>
            ) : (
              <p className="text-sm text-neutral-500">No Sanad issued yet.</p>
            )}
          </CardContent>
        </Card>

        {/* Payments */}
        <Card>
          <CardContent className="p-6">
            <h2 className="text-sm font-semibold mb-4 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-amber-500" /> Payments
            </h2>
            {payments.length > 0 ? (
              <div className="space-y-3">
                {payments.map((p: Payment) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between text-sm border-b pb-2 last:border-0 last:pb-0"
                  >
                    <div>
                      <p className="font-medium">{p.type.replace(/_/g, " ")}</p>
                      <p className="text-xs text-neutral-500">
                        {p.gateway} &middot; {p.status}
                        {p.invoiceNumber && ` · ${p.invoiceNumber}`}
                      </p>
                    </div>
                    <span className="font-mono font-medium">
                      {formatSar(p.amountHalalas)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-neutral-500">No payments recorded.</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Timestamps */}
      <Card className="mt-6">
        <CardContent className="p-6">
          <h2 className="text-sm font-semibold mb-3">Timeline</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
            <Timestamp label="Created" value={rental.createdAt} />
            <Timestamp label="Confirmed" value={rental.confirmedAt} />
            <Timestamp label="Delivered" value={rental.deliveredAt} />
            <Timestamp label="Returned" value={rental.returnedAt} />
            {rental.closedAt && <Timestamp label="Closed" value={rental.closedAt} />}
          </div>
        </CardContent>
      </Card>

      {/* Cancel action */}
      {isCancellable && (
        <div className="mt-6">
          <Button
            variant="outline"
            className="border-red-300 text-red-700 hover:bg-red-50"
            onClick={handleCancel}
            disabled={cancelling}
          >
            <XCircle className="w-4 h-4 mr-2" />
            {cancelling ? "Cancelling..." : "Cancel this rental"}
          </Button>
          {cancelError && (
            <p className="text-sm text-red-600 mt-2">{cancelError}</p>
          )}
        </div>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value?: string | number }) {
  return (
    <div className="flex justify-between">
      <span className="text-neutral-500">{label}</span>
      <span className="font-medium">{value ?? "—"}</span>
    </div>
  );
}

function Timestamp({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <p className="text-xs text-neutral-500">{label}</p>
      <p className="font-medium">
        {value ? new Date(value).toLocaleString() : "—"}
      </p>
    </div>
  );
}
