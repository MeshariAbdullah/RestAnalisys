import React from "react";
import { Link } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  FileText,
  Gavel,
  CreditCard,
  Truck,
  CheckCircle,
  Clock,
  AlertCircle,
  XCircle,
  Shield,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  rentalsApi,
  paymentsApi,
  formatSar,
  type Rental,
  type LegalCommitment,
  type SanadRecord,
  type Payment,
} from "@/lib/api";

const STATUS_COLORS: Record<string, string> = {
  pending_risk_review: "bg-amber-100 text-amber-800",
  pending_legal_signing: "bg-amber-100 text-amber-800",
  pending_payment: "bg-amber-100 text-amber-800",
  confirmed: "bg-blue-100 text-blue-700",
  out_for_delivery: "bg-blue-100 text-blue-700",
  active: "bg-green-100 text-green-700",
  return_in_transit: "bg-blue-100 text-blue-700",
  under_inspection: "bg-amber-100 text-amber-800",
  closed: "bg-green-100 text-green-700",
  closed_with_penalty: "bg-red-100 text-red-700",
  in_dispute: "bg-red-100 text-red-700",
  enforcement: "bg-red-100 text-red-700",
  cancelled: "bg-neutral-200 text-neutral-600",
};

function StatusIcon({ status }: { status: string }) {
  if (["closed"].includes(status)) return <CheckCircle className="w-4 h-4" />;
  if (["cancelled"].includes(status)) return <XCircle className="w-4 h-4" />;
  if (["in_dispute", "enforcement", "closed_with_penalty"].includes(status))
    return <AlertCircle className="w-4 h-4" />;
  return <Clock className="w-4 h-4" />;
}

interface TimelineStep {
  label: string;
  done: boolean;
  active: boolean;
}

function buildTimeline(rental: Rental): TimelineStep[] {
  const statuses = [
    "pending_legal_signing",
    "pending_payment",
    "confirmed",
    "out_for_delivery",
    "active",
    "under_inspection",
    "closed",
  ];
  const idx = statuses.indexOf(rental.status);
  const isCancelled = rental.status === "cancelled";
  const isDisputed = ["in_dispute", "enforcement"].includes(rental.status);

  return [
    { label: "Legal Signing", done: idx > 0 || isCancelled, active: idx === 0 && !isCancelled },
    { label: "Payment", done: idx > 1 || isCancelled, active: idx === 1 && !isCancelled },
    { label: "Confirmed", done: idx > 2, active: idx === 2 },
    { label: "Delivery", done: idx > 3, active: idx === 3 },
    { label: "Active", done: idx > 4 || isDisputed, active: idx === 4 },
    { label: "Return Inspection", done: idx > 5, active: idx === 5 },
    { label: "Closed", done: idx >= 6, active: false },
  ];
}

export default function RentalDetail({ id }: { id: number }) {
  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ["rental", id],
    queryFn: () => rentalsApi.get(id),
  });

  const cancelMutation = useMutation({
    mutationFn: (reason: string) => rentalsApi.cancel(id, reason),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["rental", id] }),
  });

  const payMutation = useMutation({
    mutationFn: () => paymentsApi.charge(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["rental", id] }),
  });

  if (isLoading) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <div className="h-64 rounded-xl bg-neutral-100 animate-pulse" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <p className="text-red-600">Failed to load rental details.</p>
        <Link href="/my-rentals">
          <Button variant="outline" className="mt-4">
            <ArrowLeft className="w-4 h-4 mr-2" /> Back to rentals
          </Button>
        </Link>
      </div>
    );
  }

  const { rental, legal, sanad, payments } = data;
  const timeline = buildTimeline(rental);
  const canCancel = ["pending_risk_review", "pending_legal_signing", "pending_payment"].includes(rental.status);
  const needsPayment = rental.status === "pending_payment";
  const needsLegalSign = rental.status === "pending_legal_signing";

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/my-rentals">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="w-4 h-4 mr-1" /> Back
          </Button>
        </Link>
        <div className="flex-1">
          <p className="font-mono text-sm text-neutral-500">{rental.reference}</p>
          <h1 className="text-2xl font-bold">Rental Details</h1>
        </div>
        <Badge className={`${STATUS_COLORS[rental.status] ?? "bg-neutral-100"} border-0 text-sm px-3 py-1`}>
          <StatusIcon status={rental.status} />
          <span className="ml-1.5">{rental.status.replace(/_/g, " ")}</span>
        </Badge>
      </div>

      {/* Timeline */}
      <Card>
        <CardContent className="p-6">
          <h2 className="text-sm font-semibold text-neutral-500 uppercase mb-4">Progress</h2>
          <div className="flex items-center gap-1">
            {timeline.map((step, i) => (
              <React.Fragment key={step.label}>
                <div className="flex flex-col items-center gap-1 flex-1">
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                      step.done
                        ? "bg-green-500 text-white"
                        : step.active
                        ? "bg-amber-500 text-white animate-pulse"
                        : "bg-neutral-200 text-neutral-400"
                    }`}
                  >
                    {step.done ? "✓" : i + 1}
                  </div>
                  <span className={`text-[10px] text-center leading-tight ${step.active ? "font-semibold text-amber-700" : "text-neutral-500"}`}>
                    {step.label}
                  </span>
                </div>
                {i < timeline.length - 1 && (
                  <div className={`h-0.5 flex-1 mt-[-14px] ${step.done ? "bg-green-400" : "bg-neutral-200"}`} />
                )}
              </React.Fragment>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Action Buttons */}
      {(needsLegalSign || needsPayment || canCancel) && (
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="p-6 flex flex-wrap gap-3 items-center">
            <AlertCircle className="w-5 h-5 text-amber-600" />
            <span className="text-sm font-medium text-amber-800 flex-1">
              {needsLegalSign && "This rental needs your legal signature to proceed."}
              {needsPayment && "Payment is required to confirm this rental."}
              {!needsLegalSign && !needsPayment && canCancel && "This rental can still be cancelled."}
            </span>
            {needsLegalSign && legal && (
              <Link href={`/legal/${legal.id}`}>
                <Button size="sm" className="bg-amber-600 hover:bg-amber-700 text-white">
                  <Gavel className="w-4 h-4 mr-1" /> Sign Legal Agreement
                </Button>
              </Link>
            )}
            {needsPayment && (
              <Button
                size="sm"
                className="bg-green-600 hover:bg-green-700 text-white"
                onClick={() => payMutation.mutate()}
                disabled={payMutation.isPending}
              >
                <CreditCard className="w-4 h-4 mr-1" /> {payMutation.isPending ? "Processing…" : "Pay Now"}
              </Button>
            )}
            {canCancel && (
              <Button
                size="sm"
                variant="outline"
                className="border-red-300 text-red-700 hover:bg-red-50"
                onClick={() => cancelMutation.mutate("Changed plans")}
                disabled={cancelMutation.isPending}
              >
                <XCircle className="w-4 h-4 mr-1" /> Cancel Rental
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        {/* Rental Summary */}
        <Card>
          <CardContent className="p-6 space-y-4">
            <h2 className="font-semibold flex items-center gap-2">
              <FileText className="w-4 h-4" /> Rental Summary
            </h2>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-neutral-500">Period</p>
                <p className="font-medium">{rental.startDate} → {rental.endDate}</p>
              </div>
              <div>
                <p className="text-neutral-500">Duration</p>
                <p className="font-medium">{rental.durationDays} days</p>
              </div>
              <div>
                <p className="text-neutral-500">Daily Rate</p>
                <p className="font-medium">{formatSar(rental.dailyPriceHalalas)}</p>
              </div>
              <div>
                <p className="text-neutral-500">Subtotal</p>
                <p className="font-medium">{formatSar(rental.rentalSubtotalHalalas)}</p>
              </div>
              <div>
                <p className="text-neutral-500">Platform Fee</p>
                <p className="font-medium">{formatSar(rental.platformFeeHalalas)}</p>
              </div>
              <div>
                <p className="text-neutral-500">VAT (15%)</p>
                <p className="font-medium">{formatSar(rental.vatHalalas)}</p>
              </div>
            </div>
            <div className="pt-3 border-t flex justify-between">
              <span className="font-semibold">Total Payable</span>
              <span className="font-bold text-lg">{formatSar(rental.totalPayableHalalas)}</span>
            </div>
          </CardContent>
        </Card>

        {/* Risk & Legal */}
        <Card>
          <CardContent className="p-6 space-y-4">
            <h2 className="font-semibold flex items-center gap-2">
              <Shield className="w-4 h-4" /> Trust & Legal
            </h2>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-neutral-500">Trust Score at Booking</p>
                <p className="font-medium">{rental.trustScoreAtBooking ?? "—"}/100</p>
              </div>
              <div>
                <p className="text-neutral-500">Commitment %</p>
                <p className="font-medium">{rental.legalCommitmentPct}%</p>
              </div>
              <div className="col-span-2">
                <p className="text-neutral-500">Legal Commitment Amount</p>
                <p className="font-medium">{formatSar(rental.legalCommitmentHalalas)}</p>
              </div>
            </div>
            {legal && (
              <div className="pt-3 border-t">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-neutral-500">Contract Status</span>
                  <Badge className={legal.signedAt ? "bg-green-100 text-green-700 border-0" : "bg-amber-100 text-amber-700 border-0"}>
                    {legal.signedAt ? "Signed" : legal.status.replace(/_/g, " ")}
                  </Badge>
                </div>
                {legal.signedAt && (
                  <p className="text-xs text-neutral-500 mt-1">
                    Signed {new Date(legal.signedAt).toLocaleString()}
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Sanad */}
      {sanad && (
        <Card>
          <CardContent className="p-6">
            <h2 className="font-semibold flex items-center gap-2 mb-4">
              <Gavel className="w-4 h-4" /> Promissory Note (Sanad)
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
              <div>
                <p className="text-neutral-500">Nafith Ref</p>
                <p className="font-mono font-medium">{sanad.nafithReference ?? "—"}</p>
              </div>
              <div>
                <p className="text-neutral-500">Status</p>
                <Badge className="bg-blue-100 text-blue-700 border-0">{sanad.status}</Badge>
              </div>
              <div>
                <p className="text-neutral-500">Principal</p>
                <p className="font-medium">{formatSar(sanad.principalHalalas)}</p>
              </div>
              <div>
                <p className="text-neutral-500">Maturity Date</p>
                <p className="font-medium">{sanad.maturityDate}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Payments */}
      {payments.length > 0 && (
        <Card>
          <CardContent className="p-6">
            <h2 className="font-semibold flex items-center gap-2 mb-4">
              <CreditCard className="w-4 h-4" /> Payments
            </h2>
            <div className="space-y-3">
              {payments.map((p: Payment) => (
                <div key={p.id} className="flex items-center justify-between p-3 rounded-lg bg-neutral-50 border">
                  <div>
                    <p className="text-sm font-medium capitalize">{p.type}</p>
                    <p className="text-xs text-neutral-500">
                      {p.gateway} · {p.gatewayTransactionId ?? "—"}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">{formatSar(p.amountHalalas)}</p>
                    <Badge className={`text-xs border-0 ${
                      p.status === "captured" ? "bg-green-100 text-green-700" :
                      p.status === "refunded" ? "bg-blue-100 text-blue-700" :
                      "bg-amber-100 text-amber-700"
                    }`}>
                      {p.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
            {payments.some((p: Payment) => p.invoiceQrBase64) && (
              <div className="mt-4 pt-4 border-t">
                <p className="text-xs text-neutral-500 mb-2">ZATCA Invoice QR</p>
                <img
                  src={`data:image/png;base64,${payments.find((p: Payment) => p.invoiceQrBase64)?.invoiceQrBase64}`}
                  alt="ZATCA QR"
                  className="w-32 h-32"
                />
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Timestamps */}
      <Card>
        <CardContent className="p-6">
          <h2 className="font-semibold flex items-center gap-2 mb-4">
            <Clock className="w-4 h-4" /> Timeline
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
            <div>
              <p className="text-neutral-500">Created</p>
              <p className="font-medium">{new Date(rental.createdAt).toLocaleString()}</p>
            </div>
            {rental.confirmedAt && (
              <div>
                <p className="text-neutral-500">Confirmed</p>
                <p className="font-medium">{new Date(rental.confirmedAt).toLocaleString()}</p>
              </div>
            )}
            {rental.deliveredAt && (
              <div>
                <p className="text-neutral-500">Delivered</p>
                <p className="font-medium">{new Date(rental.deliveredAt).toLocaleString()}</p>
              </div>
            )}
            {rental.returnedAt && (
              <div>
                <p className="text-neutral-500">Returned</p>
                <p className="font-medium">{new Date(rental.returnedAt).toLocaleString()}</p>
              </div>
            )}
            {rental.closedAt && (
              <div>
                <p className="text-neutral-500">Closed</p>
                <p className="font-medium">{new Date(rental.closedAt).toLocaleString()}</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
