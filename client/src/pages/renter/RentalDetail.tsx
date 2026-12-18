import React, { useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Calendar,
  CreditCard,
  FileSignature,
  Shield,
  Clock,
  CheckCircle,
  AlertCircle,
  Package,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { rentalsApi, formatSar, type Payment } from "@/lib/api";

const STATUS_STYLES: Record<string, string> = {
  pending_risk_review: "bg-neutral-200 text-neutral-700",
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

const STATUS_ICONS: Record<string, typeof Clock> = {
  pending_risk_review: Clock,
  pending_legal_signing: FileSignature,
  pending_payment: CreditCard,
  confirmed: CheckCircle,
  out_for_delivery: Package,
  active: CheckCircle,
  return_in_transit: Package,
  under_inspection: Clock,
  closed: CheckCircle,
  closed_with_penalty: AlertCircle,
  in_dispute: AlertCircle,
  enforcement: AlertCircle,
  cancelled: XCircle,
};

const CANCELLABLE = ["pending_risk_review", "pending_legal_signing", "pending_payment"];

export default function RentalDetail({ id }: { id: number }) {
  const [, navigate] = useLocation();
  const qc = useQueryClient();
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["rental", id],
    queryFn: () => rentalsApi.get(id),
  });

  async function handleCancel() {
    if (!confirm("Cancel this rental? This cannot be undone.")) return;
    setCancelling(true);
    setError(null);
    try {
      await rentalsApi.cancel(id, "Cancelled by renter");
      await qc.invalidateQueries({ queryKey: ["rental", id] });
    } catch (err) {
      setError((err as Error).message ?? "Cancellation failed");
    } finally {
      setCancelling(false);
    }
  }

  if (isLoading) return <div className="p-8">Loading rental…</div>;
  if (!data) return <div className="p-8">Rental not found.</div>;

  const { rental, legal, sanad, payments } = data;
  const StatusIcon = STATUS_ICONS[rental.status] ?? Clock;
  const statusStyle = STATUS_STYLES[rental.status] ?? "bg-neutral-200 text-neutral-700";

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <button
        onClick={() => navigate("/my-rentals")}
        className="flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-800 mb-6"
      >
        <ArrowLeft className="w-4 h-4" /> Back to my rentals
      </button>

      <div className="flex items-start justify-between gap-4 mb-6 flex-wrap">
        <div>
          <p className="font-mono text-xs text-neutral-500">{rental.reference}</p>
          <h1 className="text-3xl font-bold mt-1">Rental details</h1>
        </div>
        <Badge className={`${statusStyle} border-0 text-sm py-1 px-3`}>
          <StatusIcon className="w-3.5 h-3.5 mr-1.5" />
          {rental.status.replace(/_/g, " ")}
        </Badge>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Dates & Duration */}
        <Card>
          <CardContent className="p-6">
            <p className="text-xs uppercase tracking-wider text-neutral-500 font-medium mb-3 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" /> Rental period
            </p>
            <div className="space-y-2 text-sm">
              <Row label="Start date" value={rental.startDate} />
              <Row label="End date" value={rental.endDate} />
              <Row label="Duration" value={`${rental.durationDays} days`} />
              {rental.deliveredAt && (
                <Row label="Delivered" value={new Date(rental.deliveredAt).toLocaleDateString()} />
              )}
              {rental.returnedAt && (
                <Row label="Returned" value={new Date(rental.returnedAt).toLocaleDateString()} />
              )}
              {rental.closedAt && (
                <Row label="Closed" value={new Date(rental.closedAt).toLocaleDateString()} />
              )}
            </div>
          </CardContent>
        </Card>

        {/* Pricing */}
        <Card>
          <CardContent className="p-6">
            <p className="text-xs uppercase tracking-wider text-neutral-500 font-medium mb-3 flex items-center gap-1.5">
              <CreditCard className="w-3.5 h-3.5" /> Pricing breakdown
            </p>
            <div className="space-y-2 text-sm">
              <Row
                label={`${formatSar(rental.dailyPriceHalalas)} × ${rental.durationDays} days`}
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
            <p className="text-xs uppercase tracking-wider text-neutral-500 font-medium mb-3 flex items-center gap-1.5">
              <FileSignature className="w-3.5 h-3.5" /> Legal commitment
            </p>
            <div className="space-y-2 text-sm">
              <Row label="Commitment" value={formatSar(rental.legalCommitmentHalalas)} />
              <Row label="Percentage" value={`${rental.legalCommitmentPct}%`} />
              {rental.trustScoreAtBooking != null && (
                <Row label="Trust score at booking" value={rental.trustScoreAtBooking} />
              )}
              {legal && (
                <>
                  <Row label="Contract version" value={legal.contractVersion} />
                  <Row
                    label="Signature"
                    value={legal.signedAt ? `Signed ${new Date(legal.signedAt).toLocaleDateString()}` : legal.status.replace(/_/g, " ")}
                  />
                </>
              )}
            </div>
            {legal && legal.status === "pending_signature" && (
              <Button
                onClick={() => navigate(`/legal/${legal.id}`)}
                className="w-full mt-4 bg-amber-500 text-neutral-950 hover:bg-amber-400"
                size="sm"
              >
                Sign contract
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Sanad */}
        {sanad && (
          <Card>
            <CardContent className="p-6">
              <p className="text-xs uppercase tracking-wider text-neutral-500 font-medium mb-3 flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5" /> Sanad (promissory note)
              </p>
              <div className="space-y-2 text-sm">
                <Row label="Status" value={sanad.status.replace(/_/g, " ")} />
                {sanad.nafithReference && (
                  <Row label="Nafith ref" value={sanad.nafithReference} />
                )}
                <Row label="Principal" value={formatSar(sanad.principalHalalas)} />
                <Row label="Due amount" value={formatSar(sanad.dueHalalas)} />
                <Row label="Maturity" value={sanad.maturityDate} />
                {sanad.executionCaseNumber && (
                  <Row label="Execution case" value={sanad.executionCaseNumber} />
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Payment history */}
      {payments.length > 0 && (
        <Card className="mt-6">
          <CardContent className="p-6">
            <p className="text-xs uppercase tracking-wider text-neutral-500 font-medium mb-4 flex items-center gap-1.5">
              <CreditCard className="w-3.5 h-3.5" /> Payment history
            </p>
            <div className="space-y-3">
              {payments.map((p: Payment) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between text-sm border-b pb-3 last:border-0 last:pb-0"
                >
                  <div>
                    <p className="font-medium capitalize">{p.type.replace(/_/g, " ")}</p>
                    <p className="text-xs text-neutral-500">
                      {new Date(p.createdAt).toLocaleDateString()}
                      {p.invoiceNumber && ` · ${p.invoiceNumber}`}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">{formatSar(p.amountHalalas)}</p>
                    <Badge
                      className={`text-[10px] ${
                        p.status === "captured"
                          ? "bg-green-100 text-green-700"
                          : p.status === "refunded"
                          ? "bg-blue-100 text-blue-700"
                          : "bg-amber-100 text-amber-700"
                      } border-0`}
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

      {/* Cancel button */}
      {CANCELLABLE.includes(rental.status) && (
        <div className="mt-6">
          <Button
            variant="outline"
            className="w-full border-red-200 text-red-700 hover:bg-red-50"
            onClick={handleCancel}
            disabled={cancelling}
          >
            {cancelling ? "Cancelling…" : "Cancel rental"}
          </Button>
        </div>
      )}

      {error && (
        <div className="mt-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded p-3">
          {error}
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
