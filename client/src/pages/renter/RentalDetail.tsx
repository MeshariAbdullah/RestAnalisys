import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import {
  ArrowLeft,
  CheckCircle,
  Clock,
  AlertCircle,
  CreditCard,
  XCircle,
  FileText,
  Gavel,
  Package,
  Truck,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  rentalsApi,
  paymentsApi,
  disputesApi,
  formatSar,
  type Rental,
  type LegalCommitment,
  type SanadRecord,
  type Payment,
} from "@/lib/api";

const STATUS_STEP: Record<string, number> = {
  pending_legal_signing: 0,
  pending_payment: 1,
  confirmed: 2,
  out_for_delivery: 3,
  active: 4,
  return_in_transit: 5,
  under_inspection: 6,
  closed: 7,
  closed_with_penalty: 7,
  cancelled: -1,
  enforcement: -2,
};

const STATUS_COLOR: Record<string, string> = {
  pending_legal_signing: "bg-amber-100 text-amber-800",
  pending_payment: "bg-amber-100 text-amber-800",
  confirmed: "bg-blue-100 text-blue-700",
  out_for_delivery: "bg-blue-100 text-blue-700",
  active: "bg-green-100 text-green-700",
  return_in_transit: "bg-blue-100 text-blue-700",
  under_inspection: "bg-amber-100 text-amber-800",
  closed: "bg-green-100 text-green-700",
  closed_with_penalty: "bg-red-100 text-red-700",
  cancelled: "bg-neutral-200 text-neutral-600",
  enforcement: "bg-red-100 text-red-700",
};

const STEPS = [
  { label: "Legal Signed", icon: FileText },
  { label: "Paid", icon: CreditCard },
  { label: "Confirmed", icon: CheckCircle },
  { label: "Shipped", icon: Truck },
  { label: "In Use", icon: Package },
  { label: "Returning", icon: Truck },
  { label: "Inspection", icon: Clock },
  { label: "Closed", icon: CheckCircle },
];

export default function RentalDetail({ id }: { id: number }) {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const [showDispute, setShowDispute] = useState(false);
  const [disputeCategory, setDisputeCategory] = useState<string>("damage");
  const [disputeSummary, setDisputeSummary] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [showCancel, setShowCancel] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ["rental", id],
    queryFn: () => rentalsApi.get(id),
  });

  const payMutation = useMutation({
    mutationFn: () => paymentsApi.charge(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rental", id] });
      queryClient.invalidateQueries({ queryKey: ["rentals-mine"] });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (reason: string) => rentalsApi.cancel(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rental", id] });
      queryClient.invalidateQueries({ queryKey: ["rentals-mine"] });
      setShowCancel(false);
    },
  });

  const disputeMutation = useMutation({
    mutationFn: () =>
      disputesApi.open({
        rentalId: id,
        category: disputeCategory as "damage" | "loss" | "fraud" | "service" | "billing",
        summary: disputeSummary,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rental", id] });
      setShowDispute(false);
      setDisputeSummary("");
    },
  });

  if (isLoading) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <div className="h-8 w-48 bg-neutral-100 animate-pulse rounded mb-6" />
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-40 rounded-xl bg-neutral-100 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <button onClick={() => setLocation("/my-rentals")} className="flex items-center gap-2 text-sm text-neutral-500 hover:text-neutral-900 mb-6">
          <ArrowLeft className="w-4 h-4" /> Back to rentals
        </button>
        <Card>
          <CardContent className="p-12 text-center text-neutral-500">
            <AlertCircle className="w-12 h-12 mx-auto mb-3 text-red-300" />
            <p>Rental not found or access denied.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { rental, legal, sanad, payments: paymentsList } = data;
  const step = STATUS_STEP[rental.status] ?? 0;
  const canPay = rental.status === "pending_payment";
  const canCancel = ["pending_legal_signing", "pending_payment"].includes(rental.status);
  const canDispute = ["active", "return_in_transit", "under_inspection", "closed", "closed_with_penalty"].includes(rental.status);
  const needsLegalSign = rental.status === "pending_legal_signing" && legal;

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <button onClick={() => setLocation("/my-rentals")} className="flex items-center gap-2 text-sm text-neutral-500 hover:text-neutral-900 mb-6">
        <ArrowLeft className="w-4 h-4" /> Back to rentals
      </button>

      <div className="flex items-start justify-between gap-4 mb-8 flex-wrap">
        <div>
          <p className="font-mono text-sm text-neutral-500">{rental.reference}</p>
          <h1 className="text-2xl font-bold mt-1">Rental Details</h1>
        </div>
        <Badge className={`${STATUS_COLOR[rental.status] ?? "bg-neutral-200 text-neutral-700"} border-0 text-sm px-3 py-1`}>
          {rental.status.replace(/_/g, " ")}
        </Badge>
      </div>

      {/* Progress tracker */}
      {step >= 0 && (
        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="flex items-center justify-between overflow-x-auto gap-1">
              {STEPS.map((s, i) => {
                const Icon = s.icon;
                const done = i <= step;
                const current = i === step;
                return (
                  <div key={s.label} className="flex flex-col items-center min-w-[64px]">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      current ? "bg-amber-500 text-neutral-950" : done ? "bg-green-500 text-white" : "bg-neutral-200 text-neutral-400"
                    }`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <p className={`text-[10px] mt-1 text-center ${current ? "font-bold text-amber-600" : done ? "text-green-700" : "text-neutral-400"}`}>
                      {s.label}
                    </p>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Action buttons */}
      <div className="flex gap-3 mb-6 flex-wrap">
        {needsLegalSign && legal && (
          <Button
            className="bg-amber-500 text-neutral-950 hover:bg-amber-400"
            onClick={() => setLocation(`/legal/${legal.id}`)}
          >
            <FileText className="w-4 h-4 mr-1.5" />
            Sign Legal Commitment
          </Button>
        )}
        {canPay && (
          <Button
            className="bg-green-600 text-white hover:bg-green-500"
            onClick={() => payMutation.mutate()}
            disabled={payMutation.isPending}
          >
            <CreditCard className="w-4 h-4 mr-1.5" />
            {payMutation.isPending ? "Processing…" : "Pay Now"}
          </Button>
        )}
        {canCancel && (
          <Button variant="outline" className="border-red-300 text-red-600 hover:bg-red-50" onClick={() => setShowCancel(true)}>
            <XCircle className="w-4 h-4 mr-1.5" />
            Cancel Rental
          </Button>
        )}
        {canDispute && (
          <Button variant="outline" onClick={() => setShowDispute(true)}>
            <Gavel className="w-4 h-4 mr-1.5" />
            Open Dispute
          </Button>
        )}
      </div>

      {payMutation.isError && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6 text-red-700 text-sm">
          Payment failed: {(payMutation.error as Error).message}
        </div>
      )}

      {/* Cancel dialog */}
      {showCancel && (
        <Card className="mb-6 border-red-200">
          <CardContent className="p-6">
            <h3 className="font-semibold text-red-700 mb-3">Cancel this rental?</h3>
            <textarea
              className="w-full border rounded-lg p-3 text-sm mb-3"
              rows={3}
              placeholder="Reason for cancellation…"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
            />
            <div className="flex gap-2">
              <Button
                variant="destructive"
                disabled={!cancelReason.trim() || cancelMutation.isPending}
                onClick={() => cancelMutation.mutate(cancelReason)}
              >
                {cancelMutation.isPending ? "Cancelling…" : "Confirm Cancel"}
              </Button>
              <Button variant="outline" onClick={() => setShowCancel(false)}>
                Keep Rental
              </Button>
            </div>
            {cancelMutation.isError && (
              <p className="text-red-600 text-sm mt-2">{(cancelMutation.error as Error).message}</p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Dispute dialog */}
      {showDispute && (
        <Card className="mb-6 border-amber-200">
          <CardContent className="p-6">
            <h3 className="font-semibold mb-3">Open a dispute</h3>
            <div className="mb-3">
              <label className="text-sm text-neutral-500 block mb-1">Category</label>
              <select
                className="w-full border rounded-lg p-2 text-sm"
                value={disputeCategory}
                onChange={(e) => setDisputeCategory(e.target.value)}
              >
                <option value="damage">Damage</option>
                <option value="loss">Loss</option>
                <option value="fraud">Fraud</option>
                <option value="service">Service Issue</option>
                <option value="billing">Billing</option>
              </select>
            </div>
            <textarea
              className="w-full border rounded-lg p-3 text-sm mb-3"
              rows={3}
              placeholder="Describe the issue…"
              value={disputeSummary}
              onChange={(e) => setDisputeSummary(e.target.value)}
            />
            <div className="flex gap-2">
              <Button
                className="bg-amber-500 text-neutral-950 hover:bg-amber-400"
                disabled={!disputeSummary.trim() || disputeMutation.isPending}
                onClick={() => disputeMutation.mutate()}
              >
                {disputeMutation.isPending ? "Submitting…" : "Submit Dispute"}
              </Button>
              <Button variant="outline" onClick={() => setShowDispute(false)}>
                Cancel
              </Button>
            </div>
            {disputeMutation.isError && (
              <p className="text-red-600 text-sm mt-2">{(disputeMutation.error as Error).message}</p>
            )}
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Rental info */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Rental Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <Row label="Period" value={`${rental.startDate} → ${rental.endDate} (${rental.durationDays} days)`} />
            <Row label="Daily rate" value={formatSar(rental.dailyPriceHalalas)} />
            <Row label="Subtotal" value={formatSar(rental.rentalSubtotalHalalas)} />
            <Row label="Platform fee" value={formatSar(rental.platformFeeHalalas)} />
            <Row label="VAT (15%)" value={formatSar(rental.vatHalalas)} />
            <div className="border-t pt-3">
              <Row label="Total payable" value={formatSar(rental.totalPayableHalalas)} bold />
            </div>
            <Row label="Trust score at booking" value={rental.trustScoreAtBooking?.toString() ?? "—"} />
            <Row label="Legal commitment" value={`${formatSar(rental.legalCommitmentHalalas)} (${rental.legalCommitmentPct}%)`} />
          </CardContent>
        </Card>

        {/* Legal commitment */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Legal Commitment</CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            {legal ? (
              <div className="space-y-3">
                <Row label="Status" value={legal.status.replace(/_/g, " ")} />
                <Row label="Contract version" value={legal.contractVersion} />
                <Row label="Commitment" value={`${formatSar(legal.commitmentHalalas)} (${legal.commitmentPct}%)`} />
                {legal.signedAt && <Row label="Signed at" value={new Date(legal.signedAt).toLocaleString()} />}
              </div>
            ) : (
              <p className="text-neutral-400">No legal commitment found.</p>
            )}
          </CardContent>
        </Card>

        {/* Sanad */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Sanad (Promissory Note)</CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            {sanad ? (
              <div className="space-y-3">
                <Row label="Status" value={sanad.status.replace(/_/g, " ")} />
                <Row label="Nafith reference" value={sanad.nafithReference ?? "—"} />
                <Row label="Principal" value={formatSar(sanad.principalHalalas)} />
                <Row label="Due amount" value={formatSar(sanad.dueHalalas)} />
                <Row label="Maturity date" value={sanad.maturityDate} />
              </div>
            ) : (
              <p className="text-neutral-400">No Sanad issued yet.</p>
            )}
          </CardContent>
        </Card>

        {/* Payments */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Payments</CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            {paymentsList.length === 0 ? (
              <p className="text-neutral-400">No payments recorded.</p>
            ) : (
              <div className="space-y-3">
                {paymentsList.map((p: Payment) => (
                  <div key={p.id} className="flex items-center justify-between border-b pb-2 last:border-0">
                    <div>
                      <p className="font-medium">{p.type.replace(/_/g, " ")}</p>
                      <p className="text-neutral-500 text-xs">
                        {new Date(p.createdAt).toLocaleString()} · {p.gateway}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">{formatSar(p.amountHalalas)}</p>
                      <Badge className={`text-[10px] border-0 ${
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
            )}
          </CardContent>
        </Card>

        {/* Timeline */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg">Timeline</CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            <div className="space-y-2">
              <TimelineEntry date={rental.createdAt} label="Rental created" />
              {rental.confirmedAt && <TimelineEntry date={rental.confirmedAt} label="Payment confirmed" />}
              {rental.deliveredAt && <TimelineEntry date={rental.deliveredAt} label="Delivered to renter" />}
              {rental.returnedAt && <TimelineEntry date={rental.returnedAt} label="Returned for inspection" />}
              {rental.closedAt && <TimelineEntry date={rental.closedAt} label="Rental closed" />}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-neutral-500">{label}</span>
      <span className={bold ? "font-bold text-lg" : "font-medium"}>{value}</span>
    </div>
  );
}

function TimelineEntry({ date, label }: { date: string; label: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
      <span className="text-neutral-500 text-xs min-w-[140px]">
        {new Date(date).toLocaleString()}
      </span>
      <span>{label}</span>
    </div>
  );
}
