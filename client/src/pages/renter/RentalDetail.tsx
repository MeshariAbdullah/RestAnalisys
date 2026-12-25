import React, { useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  FileSignature,
  CreditCard,
  CheckCircle,
  Clock,
  Truck,
  Search,
  ShieldAlert,
  AlertCircle,
  XCircle,
  ArrowLeft,
  Info,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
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
  "pending_risk_review",
  "pending_legal_signing",
  "pending_payment",
  "confirmed",
  "out_for_delivery",
  "active",
  "return_in_transit",
  "under_inspection",
  "closed",
];

const STATUS_LABELS: Record<string, string> = {
  pending_risk_review: "Risk Review",
  pending_legal_signing: "Sign Contract",
  pending_payment: "Payment",
  confirmed: "Confirmed",
  out_for_delivery: "Delivery",
  active: "Active",
  return_in_transit: "Returning",
  under_inspection: "Inspection",
  closed: "Closed",
  closed_with_penalty: "Closed (Penalty)",
  in_dispute: "In Dispute",
  enforcement: "Enforcement",
  cancelled: "Cancelled",
};

function getStepIndex(status: string): number {
  const idx = STATUS_STEPS.indexOf(status);
  return idx >= 0 ? idx : -1;
}

export default function RentalDetail({ id }: { id: number }) {
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const [paying, setPaying] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["rental", id],
    queryFn: () => rentalsApi.get(id),
  });

  if (isLoading) return <div className="p-8">Loading...</div>;
  if (!data) return <div className="p-8">Rental not found.</div>;

  const { rental, legal, sanad, payments } = data;
  const stepIdx = getStepIndex(rental.status);
  const isTerminal = ["closed", "closed_with_penalty", "cancelled", "enforcement", "in_dispute"].includes(rental.status);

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
    setCancelling(true);
    setError(null);
    try {
      await rentalsApi.cancel(id, "Cancelled by renter");
      queryClient.invalidateQueries({ queryKey: ["rental", id] });
      queryClient.invalidateQueries({ queryKey: ["rentals-mine"] });
    } catch (err) {
      setError((err as Error).message ?? "Cancel failed");
    } finally {
      setCancelling(false);
    }
  }

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <button
        onClick={() => navigate("/my-rentals")}
        className="flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-900 mb-6"
      >
        <ArrowLeft className="w-4 h-4" /> Back to rentals
      </button>

      <div className="flex items-start justify-between gap-4 flex-wrap mb-6">
        <div>
          <p className="font-mono text-sm text-neutral-500">{rental.reference}</p>
          <h1 className="text-2xl font-bold mt-1">Rental details</h1>
        </div>
        <Badge
          className={`text-sm px-3 py-1 ${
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
      {!isTerminal && stepIdx >= 0 && (
        <div className="mb-8 overflow-x-auto">
          <div className="flex items-center min-w-[600px]">
            {STATUS_STEPS.slice(0, 9).map((step, i) => {
              const done = i <= stepIdx;
              const current = i === stepIdx;
              return (
                <React.Fragment key={step}>
                  <div className="flex flex-col items-center flex-shrink-0">
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                        done
                          ? current
                            ? "bg-amber-500 text-white"
                            : "bg-green-500 text-white"
                          : "bg-neutral-200 text-neutral-500"
                      }`}
                    >
                      {done && !current ? (
                        <CheckCircle className="w-4 h-4" />
                      ) : (
                        i + 1
                      )}
                    </div>
                    <p
                      className={`text-[10px] mt-1 text-center max-w-[70px] ${
                        current ? "font-semibold text-amber-700" : "text-neutral-400"
                      }`}
                    >
                      {STATUS_LABELS[step]}
                    </p>
                  </div>
                  {i < STATUS_STEPS.length - 1 && (
                    <div
                      className={`flex-1 h-0.5 mx-1 ${
                        i < stepIdx ? "bg-green-500" : "bg-neutral-200"
                      }`}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      )}

      {error && (
        <div className="mb-6 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3 flex gap-2">
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          {error}
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        {/* Rental info */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Rental summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <Row label="Duration" value={`${rental.startDate} to ${rental.endDate} (${rental.durationDays} days)`} />
            <Row label="Daily rate" value={formatSar(rental.dailyPriceHalalas)} />
            <Separator />
            <Row label="Subtotal" value={formatSar(rental.rentalSubtotalHalalas)} />
            <Row label="Platform fee" value={formatSar(rental.platformFeeHalalas)} />
            <Row label="VAT 15%" value={formatSar(rental.vatHalalas)} />
            <Separator />
            <Row label="Total payable" value={formatSar(rental.totalPayableHalalas)} bold />
          </CardContent>
        </Card>

        {/* Legal & Sanad */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Legal commitment</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <Row label="Commitment" value={`${formatSar(rental.legalCommitmentHalalas)} (${rental.legalCommitmentPct}%)`} />
            {legal && (
              <>
                <Row label="Contract version" value={legal.contractVersion} />
                <Row label="Status" value={legal.status.replace(/_/g, " ")} />
                {legal.signedAt && <Row label="Signed" value={new Date(legal.signedAt).toLocaleDateString()} />}
              </>
            )}
            {sanad && (
              <>
                <Separator />
                <p className="font-semibold text-xs uppercase text-neutral-500 pt-1">Sanad (Nafith)</p>
                <Row label="Reference" value={sanad.nafithReference ?? "Pending"} />
                <Row label="Status" value={sanad.status.replace(/_/g, " ")} />
                <Row label="Principal" value={formatSar(sanad.principalHalalas)} />
                {sanad.maturityDate && <Row label="Maturity" value={sanad.maturityDate} />}
              </>
            )}
          </CardContent>
        </Card>

        {/* Payments */}
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Payments</CardTitle>
          </CardHeader>
          <CardContent>
            {payments.length === 0 ? (
              <p className="text-sm text-neutral-500">No payments yet.</p>
            ) : (
              <div className="space-y-2">
                {payments.map((p: Payment) => (
                  <div key={p.id} className="flex items-center justify-between text-sm border rounded-lg p-3">
                    <div>
                      <p className="font-medium capitalize">{p.type.replace(/_/g, " ")}</p>
                      <p className="text-xs text-neutral-500">{p.gateway} &middot; {p.gatewayTransactionId ?? "—"}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">{formatSar(p.amountHalalas)}</p>
                      <Badge variant="outline" className="text-xs">{p.status}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Actions */}
      <div className="mt-6 flex gap-3 flex-wrap">
        {rental.status === "pending_legal_signing" && legal && (
          <Button
            onClick={() => navigate(`/legal/${legal.id}`)}
            className="bg-purple-600 text-white hover:bg-purple-500"
          >
            <FileSignature className="w-4 h-4 mr-2" />
            Sign contract
          </Button>
        )}

        {rental.status === "pending_payment" && (
          <Button
            onClick={handlePay}
            disabled={paying}
            className="bg-amber-500 text-neutral-950 hover:bg-amber-400"
          >
            <CreditCard className="w-4 h-4 mr-2" />
            {paying ? "Processing..." : "Pay now"}
          </Button>
        )}

        {["pending_risk_review", "pending_legal_signing", "pending_payment"].includes(rental.status) && (
          <Button
            variant="outline"
            onClick={handleCancel}
            disabled={cancelling}
            className="border-red-200 text-red-700 hover:bg-red-50"
          >
            <XCircle className="w-4 h-4 mr-2" />
            {cancelling ? "Cancelling..." : "Cancel rental"}
          </Button>
        )}
      </div>
    </div>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className="flex justify-between">
      <span className="text-neutral-500">{label}</span>
      <span className={bold ? "font-bold" : ""}>{value}</span>
    </div>
  );
}
