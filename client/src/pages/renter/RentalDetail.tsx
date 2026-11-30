import React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { rentalsApi, disputesApi, formatSar, type Rental, type LegalCommitment, type SanadRecord, type Payment } from "@/lib/api";
import { getStatusLabel, getStatusColor, getStatusIcon } from "@/lib/utils";
import { useToast } from "@/components/ui/toast";
import {
  ArrowLeft,
  Calendar,
  CreditCard,
  FileSignature,
  Shield,
  AlertTriangle,
  Loader2,
  XCircle,
} from "lucide-react";

interface Props {
  id: number;
}

export default function RentalDetail({ id }: Props) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["rental", id],
    queryFn: () => rentalsApi.get(id),
  });

  const cancelMutation = useMutation({
    mutationFn: (reason: string) => rentalsApi.cancel(id, reason),
    onSuccess: () => {
      toast({ type: "success", title: "Rental cancelled" });
      queryClient.invalidateQueries({ queryKey: ["rental", id] });
    },
    onError: (err: Error) => {
      toast({ type: "error", title: "Cancel failed", description: err.message });
    },
  });

  const disputeMutation = useMutation({
    mutationFn: (data: { category: "damage" | "loss" | "fraud" | "service" | "billing"; summary: string }) =>
      disputesApi.open({ rentalId: id, ...data }),
    onSuccess: () => {
      toast({ type: "success", title: "Dispute opened", description: "Our team will review your case." });
      queryClient.invalidateQueries({ queryKey: ["rental", id] });
    },
    onError: (err: Error) => {
      toast({ type: "error", title: "Failed to open dispute", description: err.message });
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-6 h-6 animate-spin text-neutral-400" />
      </div>
    );
  }

  if (!data) return <p className="p-6 text-neutral-500">Rental not found.</p>;

  const { rental, legal, sanad, payments } = data;

  const canCancel = ["pending_risk_review", "pending_legal_signing", "pending_payment"].includes(rental.status);
  const canDispute = ["active", "closed", "closed_with_penalty"].includes(rental.status);

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/my-rentals">
          <a className="p-2 rounded-lg hover:bg-neutral-100 transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </a>
        </Link>
        <div>
          <h1 className="text-2xl font-bold">{rental.reference}</h1>
          <p className="text-sm text-neutral-500">Rental Details</p>
        </div>
        <span className={`ml-auto inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${getStatusColor(rental.status)}`}>
          {getStatusIcon(rental.status)} {getStatusLabel(rental.status)}
        </span>
      </div>

      {/* Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border p-5 space-y-3">
          <h3 className="text-sm font-semibold text-neutral-500 uppercase tracking-wide flex items-center gap-2">
            <Calendar className="w-4 h-4" /> Rental Period
          </h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-neutral-500">Start Date</span>
              <span className="font-medium">{rental.startDate}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">End Date</span>
              <span className="font-medium">{rental.endDate}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">Duration</span>
              <span className="font-medium">{rental.durationDays} days</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border p-5 space-y-3">
          <h3 className="text-sm font-semibold text-neutral-500 uppercase tracking-wide flex items-center gap-2">
            <CreditCard className="w-4 h-4" /> Pricing
          </h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-neutral-500">Daily Rate</span>
              <span>{formatSar(rental.dailyPriceHalalas)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">Subtotal</span>
              <span>{formatSar(rental.rentalSubtotalHalalas)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">Platform Fee</span>
              <span>{formatSar(rental.platformFeeHalalas)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">VAT (15%)</span>
              <span>{formatSar(rental.vatHalalas)}</span>
            </div>
            <div className="flex justify-between border-t pt-2 font-semibold">
              <span>Total</span>
              <span>{formatSar(rental.totalPayableHalalas)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Legal Commitment */}
      {legal && (
        <div className="bg-white rounded-xl border p-5">
          <h3 className="text-sm font-semibold text-neutral-500 uppercase tracking-wide flex items-center gap-2 mb-3">
            <FileSignature className="w-4 h-4" /> Legal Commitment
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <div>
              <p className="text-neutral-500">Status</p>
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium mt-1 ${getStatusColor(legal.status)}`}>
                {getStatusIcon(legal.status)} {getStatusLabel(legal.status)}
              </span>
            </div>
            <div>
              <p className="text-neutral-500">Commitment Amount</p>
              <p className="font-medium mt-1">{formatSar(legal.commitmentHalalas)}</p>
            </div>
            <div>
              <p className="text-neutral-500">Commitment Rate</p>
              <p className="font-medium mt-1">{legal.commitmentPct}% of asset value</p>
            </div>
          </div>
          {legal.signedAt && (
            <p className="text-xs text-neutral-400 mt-3">
              Signed on {new Date(legal.signedAt).toLocaleDateString()}
            </p>
          )}
          {legal.status === "pending_signature" && (
            <Link href={`/legal/${legal.id}`}>
              <a className="mt-3 inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-sm font-medium text-neutral-950 hover:bg-amber-400 transition-colors">
                <FileSignature className="w-4 h-4" /> Sign Now
              </a>
            </Link>
          )}
        </div>
      )}

      {/* Sanad */}
      {sanad && (
        <div className="bg-white rounded-xl border p-5">
          <h3 className="text-sm font-semibold text-neutral-500 uppercase tracking-wide flex items-center gap-2 mb-3">
            <Shield className="w-4 h-4" /> Nafith Sanad (Promissory Note)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <div>
              <p className="text-neutral-500">Status</p>
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium mt-1 ${getStatusColor(sanad.status)}`}>
                {getStatusIcon(sanad.status)} {getStatusLabel(sanad.status)}
              </span>
            </div>
            <div>
              <p className="text-neutral-500">Principal</p>
              <p className="font-medium mt-1">{formatSar(sanad.principalHalalas)}</p>
            </div>
            <div>
              <p className="text-neutral-500">Reference</p>
              <p className="font-medium mt-1">{sanad.nafithReference ?? "—"}</p>
            </div>
          </div>
        </div>
      )}

      {/* Payments */}
      {payments.length > 0 && (
        <div className="bg-white rounded-xl border p-5">
          <h3 className="text-sm font-semibold text-neutral-500 uppercase tracking-wide flex items-center gap-2 mb-3">
            <CreditCard className="w-4 h-4" /> Payment History
          </h3>
          <div className="divide-y">
            {payments.map((p: Payment) => (
              <div key={p.id} className="flex items-center justify-between py-3 text-sm">
                <div>
                  <span className="font-medium capitalize">{p.type.replace("_", " ")}</span>
                  <span className="text-neutral-400 ml-2">via {p.gateway}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${getStatusColor(p.status)}`}>
                    {getStatusLabel(p.status)}
                  </span>
                  <span className="font-medium">{formatSar(p.amountHalalas)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-3">
        {canCancel && (
          <button
            onClick={() => {
              const reason = window.prompt("Reason for cancellation:");
              if (reason) cancelMutation.mutate(reason);
            }}
            disabled={cancelMutation.isPending}
            className="inline-flex items-center gap-2 rounded-lg border border-red-300 px-4 py-2.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50 transition-colors"
          >
            <XCircle className="w-4 h-4" />
            Cancel Rental
          </button>
        )}
        {canDispute && (
          <button
            onClick={() => {
              const summary = window.prompt("Describe the issue:");
              if (summary) disputeMutation.mutate({ category: "service", summary });
            }}
            disabled={disputeMutation.isPending}
            className="inline-flex items-center gap-2 rounded-lg border border-amber-300 px-4 py-2.5 text-sm font-medium text-amber-700 hover:bg-amber-50 disabled:opacity-50 transition-colors"
          >
            <AlertTriangle className="w-4 h-4" />
            Open Dispute
          </button>
        )}
      </div>
    </div>
  );
}
