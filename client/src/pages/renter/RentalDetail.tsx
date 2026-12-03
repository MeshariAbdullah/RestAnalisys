import React from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Calendar,
  CreditCard,
  FileSignature,
  Package,
  Shield,
  CheckCircle,
  Clock,
  AlertCircle,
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
  { color: string; bg: string; icon: typeof Clock; label?: string }
> = {
  draft: { color: "text-neutral-700", bg: "bg-neutral-100", icon: Clock },
  pending_payment: { color: "text-amber-800", bg: "bg-amber-100", icon: Clock, label: "Pending Payment" },
  confirmed: { color: "text-blue-700", bg: "bg-blue-100", icon: CheckCircle },
  in_fulfillment: { color: "text-blue-700", bg: "bg-blue-100", icon: Package, label: "In Fulfillment" },
  out_for_delivery: { color: "text-blue-700", bg: "bg-blue-100", icon: Package, label: "Out for Delivery" },
  delivered: { color: "text-green-700", bg: "bg-green-100", icon: CheckCircle },
  in_use: { color: "text-green-700", bg: "bg-green-100", icon: CheckCircle, label: "In Use" },
  awaiting_return: { color: "text-amber-800", bg: "bg-amber-100", icon: Clock, label: "Awaiting Return" },
  returned: { color: "text-green-700", bg: "bg-green-100", icon: CheckCircle },
  inspection_post_return: { color: "text-amber-800", bg: "bg-amber-100", icon: Clock, label: "Post-Return Inspection" },
  closed_clean: { color: "text-green-700", bg: "bg-green-100", icon: CheckCircle, label: "Closed (Clean)" },
  closed_with_penalty: { color: "text-red-700", bg: "bg-red-100", icon: AlertCircle, label: "Closed (Penalty)" },
  disputed: { color: "text-red-700", bg: "bg-red-100", icon: AlertCircle },
  cancelled: { color: "text-neutral-600", bg: "bg-neutral-100", icon: XCircle },
};

function StatusBadge({ status }: { status: string }) {
  const meta = STATUS_META[status] ?? STATUS_META.draft;
  const Icon = meta.icon;
  const label = meta.label ?? status.replace(/_/g, " ");
  return (
    <Badge className={`${meta.bg} ${meta.color} hover:${meta.bg} border-0 capitalize`}>
      <Icon className="w-3 h-3 mr-1" />
      {label}
    </Badge>
  );
}

function SanadStatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    pending: "bg-amber-100 text-amber-800",
    active: "bg-blue-100 text-blue-700",
    discharged: "bg-green-100 text-green-700",
    defaulted: "bg-red-100 text-red-700",
    under_execution: "bg-red-100 text-red-700",
    executed: "bg-neutral-100 text-neutral-700",
  };
  return (
    <Badge className={`${colors[status] ?? "bg-neutral-100 text-neutral-700"} border-0 capitalize`}>
      {status.replace(/_/g, " ")}
    </Badge>
  );
}

function PaymentStatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    pending: "bg-amber-100 text-amber-800",
    captured: "bg-green-100 text-green-700",
    refunded: "bg-blue-100 text-blue-700",
    failed: "bg-red-100 text-red-700",
  };
  return (
    <Badge className={`${colors[status] ?? "bg-neutral-100 text-neutral-700"} border-0 capitalize`}>
      {status.replace(/_/g, " ")}
    </Badge>
  );
}

function TimelineStep({
  label,
  date,
  active,
  done,
}: {
  label: string;
  date?: string | null;
  active: boolean;
  done: boolean;
}) {
  return (
    <div className="flex items-center gap-3">
      <div
        className={`w-3 h-3 rounded-full border-2 ${
          done
            ? "bg-green-500 border-green-500"
            : active
            ? "bg-amber-400 border-amber-400 animate-pulse"
            : "bg-white border-neutral-300"
        }`}
      />
      <div>
        <p className={`text-sm ${done ? "font-medium" : "text-neutral-500"}`}>
          {label}
        </p>
        {date && (
          <p className="text-xs text-neutral-400">
            {new Date(date).toLocaleDateString("en-SA", {
              year: "numeric",
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </p>
        )}
      </div>
    </div>
  );
}

export default function RentalDetail({ id }: { id: number }) {
  const [, navigate] = useLocation();

  const { data, isLoading, error } = useQuery({
    queryKey: ["rental-detail", id],
    queryFn: () => rentalsApi.get(id),
  });

  if (isLoading) {
    return (
      <div className="p-8 max-w-5xl mx-auto">
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-32 rounded-xl bg-neutral-100 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-8 max-w-5xl mx-auto">
        <Card>
          <CardContent className="p-12 text-center text-red-600">
            <AlertCircle className="w-10 h-10 mx-auto mb-3" />
            <p>Failed to load rental details.</p>
            <Button variant="outline" className="mt-4" onClick={() => navigate("/my-rentals")}>
              Back to My Rentals
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { rental, legal, sanad, payments } = data;

  const timelineSteps = [
    { label: "Rental created", date: rental.createdAt, status: "draft" },
    { label: "Contract signed", date: legal?.signedAt, status: "pending_payment" },
    { label: "Payment confirmed", date: rental.confirmedAt, status: "confirmed" },
    { label: "Delivered", date: rental.deliveredAt, status: "delivered" },
    { label: "Returned", date: rental.returnedAt, status: "returned" },
    { label: "Closed", date: rental.closedAt, status: "closed_clean" },
  ];

  const statusOrder = ["draft", "pending_payment", "confirmed", "in_fulfillment", "out_for_delivery", "delivered", "in_use", "awaiting_return", "returned", "inspection_post_return", "closed_clean", "closed_with_penalty"];
  const currentIndex = statusOrder.indexOf(rental.status);

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <button
        onClick={() => navigate("/my-rentals")}
        className="flex items-center gap-2 text-sm text-neutral-500 hover:text-neutral-800 mb-6"
      >
        <ArrowLeft className="w-4 h-4" /> Back to My Rentals
      </button>

      {/* Header */}
      <div className="flex items-start justify-between gap-6 flex-wrap mb-8">
        <div>
          <p className="font-mono text-xs text-neutral-500">{rental.reference}</p>
          <h1 className="text-3xl font-bold mt-1">Rental #{rental.id}</h1>
          <div className="mt-2">
            <StatusBadge status={rental.status} />
          </div>
        </div>
        <div className="text-right">
          <p className="text-xs text-neutral-500 uppercase">Total payable</p>
          <p className="text-2xl font-bold">{formatSar(rental.totalPayableHalalas)}</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left column — main details */}
        <div className="lg:col-span-2 space-y-6">
          {/* Dates & pricing */}
          <Card>
            <CardContent className="p-6">
              <h2 className="text-sm font-semibold uppercase text-neutral-500 mb-4 flex items-center gap-2">
                <Calendar className="w-4 h-4" /> Rental period & pricing
              </h2>
              <div className="grid sm:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <div>
                    <p className="text-xs text-neutral-500">Start date</p>
                    <p className="font-medium">{rental.startDate}</p>
                  </div>
                  <div>
                    <p className="text-xs text-neutral-500">End date</p>
                    <p className="font-medium">{rental.endDate}</p>
                  </div>
                  <div>
                    <p className="text-xs text-neutral-500">Duration</p>
                    <p className="font-medium">{rental.durationDays} days</p>
                  </div>
                </div>
                <div className="space-y-3">
                  <div>
                    <p className="text-xs text-neutral-500">Daily rate</p>
                    <p className="font-medium">{formatSar(rental.dailyPriceHalalas)}/day</p>
                  </div>
                  <div>
                    <p className="text-xs text-neutral-500">Subtotal</p>
                    <p className="font-medium">{formatSar(rental.rentalSubtotalHalalas)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-neutral-500">Platform fee</p>
                    <p className="font-medium">{formatSar(rental.platformFeeHalalas)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-neutral-500">VAT (15%)</p>
                    <p className="font-medium">{formatSar(rental.vatHalalas)}</p>
                  </div>
                  <div className="pt-2 border-t">
                    <p className="text-xs text-neutral-500">Total</p>
                    <p className="font-bold text-lg">{formatSar(rental.totalPayableHalalas)}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Legal commitment */}
          {legal && (
            <Card>
              <CardContent className="p-6">
                <h2 className="text-sm font-semibold uppercase text-neutral-500 mb-4 flex items-center gap-2">
                  <FileSignature className="w-4 h-4" /> Legal commitment
                </h2>
                <div className="grid sm:grid-cols-3 gap-4">
                  <div>
                    <p className="text-xs text-neutral-500">Status</p>
                    <Badge
                      className={`mt-1 border-0 capitalize ${
                        legal.status === "signed"
                          ? "bg-green-100 text-green-700"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {legal.status.replace(/_/g, " ")}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-xs text-neutral-500">Commitment amount</p>
                    <p className="font-bold text-amber-700">{formatSar(legal.commitmentHalalas)}</p>
                    <p className="text-xs text-neutral-500">{legal.commitmentPct}% of evaluated value</p>
                  </div>
                  <div>
                    <p className="text-xs text-neutral-500">Contract version</p>
                    <p className="font-medium">{legal.contractVersion}</p>
                    {legal.signedAt && (
                      <p className="text-xs text-neutral-400 mt-1">
                        Signed {new Date(legal.signedAt).toLocaleDateString("en-SA")}
                      </p>
                    )}
                  </div>
                </div>
                {legal.status === "pending" && (
                  <Button
                    className="mt-4 bg-amber-500 text-neutral-950 hover:bg-amber-400"
                    onClick={() => navigate(`/legal/${legal.id}`)}
                  >
                    Review & sign contract
                  </Button>
                )}
              </CardContent>
            </Card>
          )}

          {/* Sanad */}
          {sanad && (
            <Card>
              <CardContent className="p-6">
                <h2 className="text-sm font-semibold uppercase text-neutral-500 mb-4 flex items-center gap-2">
                  <Shield className="w-4 h-4" /> Nafith Sanad (promissory note)
                </h2>
                <div className="grid sm:grid-cols-3 gap-4">
                  <div>
                    <p className="text-xs text-neutral-500">Status</p>
                    <SanadStatusBadge status={sanad.status} />
                  </div>
                  <div>
                    <p className="text-xs text-neutral-500">Principal</p>
                    <p className="font-bold">{formatSar(sanad.principalHalalas)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-neutral-500">Maturity date</p>
                    <p className="font-medium">{sanad.maturityDate}</p>
                  </div>
                </div>
                {sanad.nafithReference && (
                  <p className="text-xs text-neutral-400 mt-3">
                    Nafith ref: {sanad.nafithReference}
                  </p>
                )}
              </CardContent>
            </Card>
          )}

          {/* Payments */}
          {payments.length > 0 && (
            <Card>
              <CardContent className="p-6">
                <h2 className="text-sm font-semibold uppercase text-neutral-500 mb-4 flex items-center gap-2">
                  <CreditCard className="w-4 h-4" /> Payments
                </h2>
                <div className="space-y-3">
                  {payments.map((p: Payment) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between py-3 border-b last:border-0"
                    >
                      <div>
                        <p className="font-medium capitalize">{p.type.replace(/_/g, " ")}</p>
                        <p className="text-xs text-neutral-400">
                          {p.gateway} · {new Date(p.createdAt).toLocaleDateString("en-SA")}
                        </p>
                        {p.invoiceNumber && (
                          <p className="text-xs text-neutral-400">
                            Invoice: {p.invoiceNumber}
                          </p>
                        )}
                      </div>
                      <div className="text-right">
                        <p className="font-bold">{formatSar(p.amountHalalas)}</p>
                        <PaymentStatusBadge status={p.status} />
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right column — timeline */}
        <div className="space-y-6">
          <Card>
            <CardContent className="p-6">
              <h2 className="text-sm font-semibold uppercase text-neutral-500 mb-4">
                Timeline
              </h2>
              <div className="space-y-4 relative">
                <div className="absolute left-[5px] top-2 bottom-2 w-px bg-neutral-200" />
                {timelineSteps.map((step, i) => {
                  const stepIdx = statusOrder.indexOf(step.status);
                  const done = !!step.date;
                  const active = !done && (i === 0 || !!timelineSteps[i - 1]?.date) && currentIndex >= stepIdx - 1;
                  return (
                    <TimelineStep
                      key={step.label}
                      label={step.label}
                      date={step.date}
                      done={done}
                      active={active}
                    />
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Quick info */}
          <Card>
            <CardContent className="p-6 space-y-3">
              <h2 className="text-sm font-semibold uppercase text-neutral-500 mb-2">
                Quick info
              </h2>
              <div>
                <p className="text-xs text-neutral-500">Trust score at booking</p>
                <p className="font-medium">{rental.trustScoreAtBooking ?? "N/A"}</p>
              </div>
              <div>
                <p className="text-xs text-neutral-500">Legal commitment %</p>
                <p className="font-medium">{rental.legalCommitmentPct}%</p>
              </div>
              <div>
                <p className="text-xs text-neutral-500">Commitment amount</p>
                <p className="font-bold text-amber-700">{formatSar(rental.legalCommitmentHalalas)}</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
