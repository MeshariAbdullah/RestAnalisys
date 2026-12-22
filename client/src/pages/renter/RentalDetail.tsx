import React from "react";
import { Link } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  FileSignature,
  CreditCard,
  Truck,
  CheckCircle,
  Clock,
  AlertTriangle,
  Shield,
  Package,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { rentalsApi, legalApi, paymentsApi, formatSar } from "@/lib/api";
import { useToast } from "@/components/ui/toaster";

const STATUS_STEPS = [
  { key: "pending_legal_signing", label: "Sign contract", icon: FileSignature },
  { key: "pending_payment", label: "Payment", icon: CreditCard },
  { key: "confirmed", label: "Confirmed", icon: CheckCircle },
  { key: "out_for_delivery", label: "Shipping", icon: Truck },
  { key: "active", label: "In use", icon: Package },
  { key: "under_inspection", label: "Inspection", icon: Shield },
  { key: "closed", label: "Closed", icon: CheckCircle },
];

function statusIndex(status: string): number {
  if (status === "closed_with_penalty" || status === "closed") return 6;
  if (status === "return_in_transit") return 4;
  const idx = STATUS_STEPS.findIndex((s) => s.key === status);
  return idx >= 0 ? idx : -1;
}

export default function RentalDetail({ id }: { id: number }) {
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["rental", id],
    queryFn: () => rentalsApi.get(id),
  });

  const payMut = useMutation({
    mutationFn: () => paymentsApi.charge(id),
    onSuccess: () => {
      toast("Payment captured successfully");
      qc.invalidateQueries({ queryKey: ["rental", id] });
      qc.invalidateQueries({ queryKey: ["rentals-mine"] });
    },
    onError: (e: Error) => toast(e.message, "error"),
  });

  const cancelMut = useMutation({
    mutationFn: () => rentalsApi.cancel(id, "Cancelled by renter"),
    onSuccess: () => {
      toast("Rental cancelled");
      qc.invalidateQueries({ queryKey: ["rental", id] });
      qc.invalidateQueries({ queryKey: ["rentals-mine"] });
    },
    onError: (e: Error) => toast(e.message, "error"),
  });

  if (isLoading) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <div className="h-64 rounded-xl bg-neutral-100 animate-pulse" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-8 max-w-4xl mx-auto text-center text-neutral-500">
        Rental not found.
      </div>
    );
  }

  const { rental, legal, sanad, payments } = data;
  const currentStep = statusIndex(rental.status);
  const isCancellable = [
    "pending_risk_review",
    "pending_legal_signing",
    "pending_payment",
  ].includes(rental.status);

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <Link href="/my-rentals">
        <a className="inline-flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-900 mb-6">
          <ArrowLeft className="w-4 h-4" /> Back to rentals
        </a>
      </Link>

      <div className="flex items-start justify-between gap-4 mb-8">
        <div>
          <p className="font-mono text-xs text-neutral-500">{rental.reference}</p>
          <h1 className="text-2xl font-bold mt-1">Rental Details</h1>
        </div>
        <Badge
          className={`text-sm px-3 py-1 ${
            rental.status === "closed"
              ? "bg-green-100 text-green-700"
              : rental.status === "cancelled"
              ? "bg-neutral-200 text-neutral-600"
              : rental.status === "enforcement" || rental.status === "in_dispute"
              ? "bg-red-100 text-red-700"
              : "bg-blue-100 text-blue-700"
          }`}
        >
          {rental.status.replace(/_/g, " ")}
        </Badge>
      </div>

      {/* Progress tracker */}
      {currentStep >= 0 && !["cancelled", "enforcement", "in_dispute"].includes(rental.status) && (
        <div className="mb-8 overflow-x-auto">
          <div className="flex items-center min-w-[600px]">
            {STATUS_STEPS.map((step, i) => {
              const done = i <= currentStep;
              const Icon = step.icon;
              return (
                <React.Fragment key={step.key}>
                  <div className="flex flex-col items-center gap-1.5 flex-shrink-0">
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center ${
                        done
                          ? "bg-amber-500 text-neutral-950"
                          : "bg-neutral-200 text-neutral-400"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <span
                      className={`text-[11px] whitespace-nowrap ${
                        done ? "text-neutral-900 font-medium" : "text-neutral-400"
                      }`}
                    >
                      {step.label}
                    </span>
                  </div>
                  {i < STATUS_STEPS.length - 1 && (
                    <div
                      className={`flex-1 h-0.5 mx-2 ${
                        i < currentStep ? "bg-amber-500" : "bg-neutral-200"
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
        {/* Pricing */}
        <Card>
          <CardContent className="p-6">
            <h2 className="font-semibold mb-4">Pricing</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-neutral-500">Duration</span>
                <span>{rental.durationDays} days</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Daily rate</span>
                <span>{formatSar(rental.dailyPriceHalalas)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Subtotal</span>
                <span>{formatSar(rental.rentalSubtotalHalalas)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Platform fee</span>
                <span>{formatSar(rental.platformFeeHalalas)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">VAT (15%)</span>
                <span>{formatSar(rental.vatHalalas)}</span>
              </div>
              <div className="flex justify-between font-bold pt-2 border-t">
                <span>Total</span>
                <span>{formatSar(rental.totalPayableHalalas)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Dates & legal */}
        <Card>
          <CardContent className="p-6">
            <h2 className="font-semibold mb-4">Schedule & Legal</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-neutral-500">Start date</span>
                <span>{rental.startDate}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">End date</span>
                <span>{rental.endDate}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Legal commitment</span>
                <span>
                  {formatSar(rental.legalCommitmentHalalas)} ({rental.legalCommitmentPct}%)
                </span>
              </div>
              {sanad && (
                <>
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Sanad status</span>
                    <Badge variant="outline" className="text-xs">
                      {sanad.status.replace(/_/g, " ")}
                    </Badge>
                  </div>
                  {sanad.nafithReference && (
                    <div className="flex justify-between">
                      <span className="text-neutral-500">Nafith ref</span>
                      <span className="font-mono text-xs">{sanad.nafithReference}</span>
                    </div>
                  )}
                </>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Payments */}
        <Card className="md:col-span-2">
          <CardContent className="p-6">
            <h2 className="font-semibold mb-4">Payments</h2>
            {payments.length === 0 ? (
              <p className="text-sm text-neutral-500">No payments recorded yet.</p>
            ) : (
              <div className="space-y-3">
                {payments.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between text-sm border rounded-lg p-3"
                  >
                    <div className="flex items-center gap-3">
                      <CreditCard className="w-4 h-4 text-neutral-400" />
                      <div>
                        <span className="font-medium">{p.type.replace(/_/g, " ")}</span>
                        <span className="text-neutral-500 ml-2">
                          via {p.gateway}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <Badge
                        variant="outline"
                        className={
                          p.status === "captured"
                            ? "border-green-300 text-green-700"
                            : p.status === "failed"
                            ? "border-red-300 text-red-700"
                            : ""
                        }
                      >
                        {p.status}
                      </Badge>
                      <span className="font-semibold">{formatSar(p.amountHalalas)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Actions */}
      <div className="flex gap-3 mt-6">
        {rental.status === "pending_legal_signing" && legal && (
          <Link href={`/legal/${legal.id}`}>
            <Button className="bg-amber-500 text-neutral-950 hover:bg-amber-400">
              <FileSignature className="w-4 h-4 mr-2" />
              Sign contract
            </Button>
          </Link>
        )}
        {rental.status === "pending_payment" && (
          <Button
            onClick={() => payMut.mutate()}
            disabled={payMut.isPending}
            className="bg-amber-500 text-neutral-950 hover:bg-amber-400"
          >
            <CreditCard className="w-4 h-4 mr-2" />
            {payMut.isPending ? "Processing..." : "Pay now"}
          </Button>
        )}
        {isCancellable && (
          <Button
            variant="outline"
            onClick={() => cancelMut.mutate()}
            disabled={cancelMut.isPending}
            className="border-red-300 text-red-600 hover:bg-red-50"
          >
            {cancelMut.isPending ? "Cancelling..." : "Cancel rental"}
          </Button>
        )}
      </div>
    </div>
  );
}
