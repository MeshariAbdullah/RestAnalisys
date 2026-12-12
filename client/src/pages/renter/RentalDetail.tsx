import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import {
  ArrowLeft,
  CheckCircle,
  Clock,
  AlertCircle,
  FileSignature,
  CreditCard,
  Shield,
  Package,
  Gavel,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { rentalsApi, disputesApi, formatSar } from "@/lib/api";
import { useToast } from "@/components/ui/toast";

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    pending_legal_signing: "bg-amber-100 text-amber-800",
    pending_payment: "bg-amber-100 text-amber-800",
    confirmed: "bg-blue-100 text-blue-700",
    out_for_delivery: "bg-blue-100 text-blue-700",
    active: "bg-green-100 text-green-700",
    return_in_transit: "bg-amber-100 text-amber-700",
    under_inspection: "bg-amber-100 text-amber-700",
    closed: "bg-green-100 text-green-700",
    closed_with_penalty: "bg-red-100 text-red-700",
    in_dispute: "bg-red-100 text-red-700",
    enforcement: "bg-red-100 text-red-700",
    cancelled: "bg-neutral-200 text-neutral-600",
  };
  return (
    <Badge className={`${colors[status] ?? "bg-neutral-200 text-neutral-700"} hover:${colors[status] ?? ""} border-0`}>
      {status.replace(/_/g, " ")}
    </Badge>
  );
}

export default function RentalDetail({ id }: { id: number }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showDispute, setShowDispute] = useState(false);
  const [disputeCategory, setDisputeCategory] = useState<string>("");
  const [disputeSummary, setDisputeSummary] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [showCancel, setShowCancel] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ["rental", id],
    queryFn: () => rentalsApi.get(id),
  });

  const cancelMutation = useMutation({
    mutationFn: (reason: string) => rentalsApi.cancel(id, reason),
    onSuccess: () => {
      toast("Rental cancelled successfully", "success");
      queryClient.invalidateQueries({ queryKey: ["rental", id] });
      queryClient.invalidateQueries({ queryKey: ["rentals-mine"] });
      setShowCancel(false);
    },
    onError: (err: Error) => toast(err.message, "error"),
  });

  const disputeMutation = useMutation({
    mutationFn: () =>
      disputesApi.open({
        rentalId: id,
        category: disputeCategory as any,
        summary: disputeSummary,
      }),
    onSuccess: () => {
      toast("Dispute filed successfully", "success");
      setShowDispute(false);
      setDisputeCategory("");
      setDisputeSummary("");
    },
    onError: (err: Error) => toast(err.message, "error"),
  });

  const canCancel = data?.rental &&
    ["pending_legal_signing", "pending_payment"].includes(data.rental.status);
  const canFileDispute = data?.rental &&
    ["active", "closed", "closed_with_penalty"].includes(data.rental.status);

  if (isLoading) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <div className="h-8 w-48 bg-neutral-100 rounded animate-pulse mb-6" />
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 bg-neutral-100 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <p className="text-red-500">Failed to load rental details.</p>
        <Link href="/my-rentals">
          <Button variant="outline" className="mt-4">
            <ArrowLeft className="w-4 h-4 mr-2" /> Back to rentals
          </Button>
        </Link>
      </div>
    );
  }

  const { rental, legal, sanad, payments } = data;

  return (
    <div className="p-8 max-w-4xl mx-auto">
        <Link href="/my-rentals">
          <a className="inline-flex items-center gap-1 text-sm text-neutral-500 hover:text-neutral-700 mb-4">
            <ArrowLeft className="w-4 h-4" /> Back to rentals
          </a>
        </Link>

        <div className="flex items-start justify-between gap-4 mb-6 flex-wrap">
          <div>
            <p className="font-mono text-sm text-neutral-500">{rental.reference}</p>
            <h1 className="text-2xl font-bold mt-1">Rental details</h1>
          </div>
          <StatusBadge status={rental.status} />
        </div>

        {/* Rental summary */}
        <Card className="mb-4">
          <CardContent className="p-6">
            <div className="flex items-center gap-2 text-sm font-medium text-neutral-700 mb-4">
              <Package className="w-4 h-4" /> Rental summary
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <p className="text-neutral-500">Period</p>
                <p className="font-medium">{rental.startDate} - {rental.endDate}</p>
              </div>
              <div>
                <p className="text-neutral-500">Duration</p>
                <p className="font-medium">{rental.durationDays} days</p>
              </div>
              <div>
                <p className="text-neutral-500">Daily rate</p>
                <p className="font-medium">{formatSar(rental.dailyPriceHalalas)}</p>
              </div>
              <div>
                <p className="text-neutral-500">Total</p>
                <p className="font-bold text-lg">{formatSar(rental.totalPayableHalalas)}</p>
              </div>
            </div>
            <div className="border-t mt-4 pt-4 grid grid-cols-3 gap-4 text-sm">
              <div>
                <p className="text-neutral-500">Subtotal</p>
                <p>{formatSar(rental.rentalSubtotalHalalas)}</p>
              </div>
              <div>
                <p className="text-neutral-500">Platform fee</p>
                <p>{formatSar(rental.platformFeeHalalas)}</p>
              </div>
              <div>
                <p className="text-neutral-500">VAT (15%)</p>
                <p>{formatSar(rental.vatHalalas)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Legal commitment */}
        {legal && (
          <Card className="mb-4">
            <CardContent className="p-6">
              <div className="flex items-center gap-2 text-sm font-medium text-neutral-700 mb-4">
                <FileSignature className="w-4 h-4" /> Legal commitment
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                <div>
                  <p className="text-neutral-500">Status</p>
                  <Badge className={
                    legal.status === "signed" || legal.status === "active"
                      ? "bg-green-100 text-green-700 border-0"
                      : "bg-amber-100 text-amber-700 border-0"
                  }>
                    {legal.status.replace(/_/g, " ")}
                  </Badge>
                </div>
                <div>
                  <p className="text-neutral-500">Commitment amount</p>
                  <p className="font-medium">{formatSar(legal.commitmentHalalas)} ({legal.commitmentPct}%)</p>
                </div>
                <div>
                  <p className="text-neutral-500">Signed</p>
                  <p>{legal.signedAt ? new Date(legal.signedAt).toLocaleDateString() : "Pending"}</p>
                </div>
              </div>
              {legal.status === "pending_signature" && (
                <div className="mt-4">
                  <Link href={`/legal/${legal.id}`}>
                    <Button className="bg-amber-500 text-neutral-950 hover:bg-amber-400">
                      <FileSignature className="w-4 h-4 mr-2" /> Sign contract
                    </Button>
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Sanad */}
        {sanad && (
          <Card className="mb-4">
            <CardContent className="p-6">
              <div className="flex items-center gap-2 text-sm font-medium text-neutral-700 mb-4">
                <Shield className="w-4 h-4" /> Nafith Sanad
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <p className="text-neutral-500">Status</p>
                  <Badge className={
                    sanad.status === "discharged"
                      ? "bg-green-100 text-green-700 border-0"
                      : sanad.status === "under_execution"
                        ? "bg-red-100 text-red-700 border-0"
                        : "bg-blue-100 text-blue-700 border-0"
                  }>
                    {sanad.status.replace(/_/g, " ")}
                  </Badge>
                </div>
                <div>
                  <p className="text-neutral-500">Reference</p>
                  <p className="font-mono text-xs">{sanad.nafithReference ?? "Pending"}</p>
                </div>
                <div>
                  <p className="text-neutral-500">Principal</p>
                  <p className="font-medium">{formatSar(sanad.principalHalalas)}</p>
                </div>
                <div>
                  <p className="text-neutral-500">Maturity</p>
                  <p>{sanad.maturityDate ?? "N/A"}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Payments */}
        {payments.length > 0 && (
          <Card className="mb-4">
            <CardContent className="p-6">
              <div className="flex items-center gap-2 text-sm font-medium text-neutral-700 mb-4">
                <CreditCard className="w-4 h-4" /> Payments
              </div>
              <div className="space-y-3">
                {payments.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between text-sm border-b border-neutral-100 pb-2 last:border-0"
                  >
                    <div>
                      <p className="font-medium capitalize">{p.type.replace(/_/g, " ")}</p>
                      <p className="text-xs text-neutral-500">
                        {new Date(p.createdAt).toLocaleDateString()}
                        {p.invoiceNumber && ` · Invoice ${p.invoiceNumber}`}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium">{formatSar(p.amountHalalas)}</p>
                      <Badge className={
                        p.status === "captured"
                          ? "bg-green-100 text-green-700 border-0"
                          : p.status === "failed"
                            ? "bg-red-100 text-red-700 border-0"
                            : "bg-amber-100 text-amber-700 border-0"
                      }>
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
        <div className="flex gap-3 flex-wrap mt-6">
          {canCancel && !showCancel && (
            <Button
              variant="outline"
              onClick={() => setShowCancel(true)}
              className="border-red-200 text-red-600 hover:bg-red-50"
            >
              Cancel rental
            </Button>
          )}
          {canFileDispute && !showDispute && (
            <Button
              variant="outline"
              onClick={() => setShowDispute(true)}
            >
              <Gavel className="w-4 h-4 mr-2" /> File dispute
            </Button>
          )}
        </div>

        {/* Cancel form */}
        {showCancel && (
          <Card className="mt-4 border-red-200">
            <CardContent className="p-6">
              <h3 className="font-semibold mb-3 text-red-700">Cancel this rental</h3>
              <div className="space-y-3">
                <div>
                  <Label htmlFor="cancel-reason">Reason</Label>
                  <Textarea
                    id="cancel-reason"
                    placeholder="Why are you cancelling?"
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                  />
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setShowCancel(false)}
                  >
                    Never mind
                  </Button>
                  <Button
                    className="bg-red-600 text-white hover:bg-red-700"
                    disabled={cancelReason.length < 3 || cancelMutation.isPending}
                    onClick={() => cancelMutation.mutate(cancelReason)}
                  >
                    {cancelMutation.isPending ? "Cancelling..." : "Confirm cancellation"}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Dispute form */}
        {showDispute && (
          <Card className="mt-4">
            <CardContent className="p-6">
              <h3 className="font-semibold mb-3">File a dispute</h3>
              <div className="space-y-3">
                <div>
                  <Label>Category</Label>
                  <Select value={disputeCategory} onValueChange={setDisputeCategory}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="damage">Damage</SelectItem>
                      <SelectItem value="loss">Loss</SelectItem>
                      <SelectItem value="fraud">Fraud</SelectItem>
                      <SelectItem value="service">Service issue</SelectItem>
                      <SelectItem value="billing">Billing</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="dispute-summary">Description</Label>
                  <Textarea
                    id="dispute-summary"
                    placeholder="Describe the issue (at least 10 characters)"
                    value={disputeSummary}
                    onChange={(e) => setDisputeSummary(e.target.value)}
                  />
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setShowDispute(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    className="bg-amber-500 text-neutral-950 hover:bg-amber-400"
                    disabled={
                      !disputeCategory ||
                      disputeSummary.length < 10 ||
                      disputeMutation.isPending
                    }
                    onClick={() => disputeMutation.mutate()}
                  >
                    {disputeMutation.isPending ? "Submitting..." : "Submit dispute"}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
    </div>
  );
}
