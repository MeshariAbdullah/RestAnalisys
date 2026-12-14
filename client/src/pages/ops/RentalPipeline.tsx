import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Package,
  Truck,
  CheckCircle2,
  ArrowRight,
  ClipboardCheck,
  Timer,
  AlertTriangle,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { rentalsApi, formatSar, type Rental } from "@/lib/api";

const PIPELINE_STATUSES = [
  "confirmed",
  "out_for_delivery",
  "active",
  "return_in_transit",
  "under_inspection",
] as const;

type PipelineStatus = (typeof PIPELINE_STATUSES)[number];

const STATUS_CONFIG: Record<
  PipelineStatus,
  { label: string; color: string; icon: typeof Package; action?: string; actionLabel?: string }
> = {
  confirmed: {
    label: "Confirmed",
    color: "bg-blue-100 text-blue-700",
    icon: Package,
    action: "fulfill",
    actionLabel: "Schedule Delivery",
  },
  out_for_delivery: {
    label: "Out for Delivery",
    color: "bg-amber-100 text-amber-700",
    icon: Truck,
    action: "delivered",
    actionLabel: "Mark Delivered",
  },
  active: {
    label: "Active",
    color: "bg-green-100 text-green-700",
    icon: Timer,
    action: "returned",
    actionLabel: "Mark Returned",
  },
  return_in_transit: {
    label: "Return in Transit",
    color: "bg-purple-100 text-purple-700",
    icon: Truck,
    action: "returned",
    actionLabel: "Mark Returned",
  },
  under_inspection: {
    label: "Under Inspection",
    color: "bg-orange-100 text-orange-700",
    icon: ClipboardCheck,
  },
};

export default function RentalPipeline() {
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [closingId, setClosingId] = useState<number | null>(null);
  const [closeOutcome, setCloseOutcome] = useState<string>("clean");

  const { data: allRentals, isLoading } = useQuery({
    queryKey: ["all-rentals"],
    queryFn: () => rentalsApi.list(),
  });

  const fulfillMut = useMutation({
    mutationFn: (id: number) => rentalsApi.fulfill(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["all-rentals"] }),
  });

  const deliveredMut = useMutation({
    mutationFn: (id: number) => rentalsApi.delivered(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["all-rentals"] }),
  });

  const returnedMut = useMutation({
    mutationFn: (id: number) => rentalsApi.returned(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["all-rentals"] }),
  });

  const closeMut = useMutation({
    mutationFn: ({ id, outcome }: { id: number; outcome: string }) =>
      rentalsApi.close(id, outcome as "clean" | "penalty" | "major_damage" | "loss"),
    onSuccess: () => {
      setClosingId(null);
      qc.invalidateQueries({ queryKey: ["all-rentals"] });
    },
  });

  const pipelineRentals = (allRentals ?? []).filter((r: Rental) =>
    PIPELINE_STATUSES.includes(r.status as PipelineStatus)
  );

  const filtered =
    statusFilter === "all"
      ? pipelineRentals
      : pipelineRentals.filter((r: Rental) => r.status === statusFilter);

  const counts = PIPELINE_STATUSES.reduce(
    (acc, s) => {
      acc[s] = pipelineRentals.filter((r: Rental) => r.status === s).length;
      return acc;
    },
    {} as Record<string, number>
  );

  function handleAction(rental: Rental) {
    const cfg = STATUS_CONFIG[rental.status as PipelineStatus];
    if (!cfg?.action) return;
    if (cfg.action === "fulfill") fulfillMut.mutate(rental.id);
    else if (cfg.action === "delivered") deliveredMut.mutate(rental.id);
    else if (cfg.action === "returned") returnedMut.mutate(rental.id);
  }

  const anyLoading =
    fulfillMut.isPending || deliveredMut.isPending || returnedMut.isPending || closeMut.isPending;

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <h1 className="text-3xl font-bold mb-2">Rental Pipeline</h1>
      <p className="text-neutral-500 mb-6">
        Progress rentals through the fulfillment lifecycle.
      </p>

      {/* Pipeline stage counts */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
        {PIPELINE_STATUSES.map((s) => {
          const cfg = STATUS_CONFIG[s];
          const Icon = cfg.icon;
          return (
            <button
              key={s}
              onClick={() => setStatusFilter(statusFilter === s ? "all" : s)}
              className={`rounded-lg border p-4 text-left transition-all ${
                statusFilter === s
                  ? "border-amber-400 bg-amber-50 shadow-sm"
                  : "border-neutral-200 hover:border-neutral-300"
              }`}
            >
              <Icon className="w-5 h-5 text-neutral-400 mb-1" />
              <p className="text-2xl font-bold">{counts[s]}</p>
              <p className="text-xs text-neutral-500">{cfg.label}</p>
            </button>
          );
        })}
      </div>

      {statusFilter !== "all" && (
        <div className="flex items-center gap-2 mb-4">
          <Badge variant="outline">{STATUS_CONFIG[statusFilter as PipelineStatus]?.label}</Badge>
          <button
            onClick={() => setStatusFilter("all")}
            className="text-xs text-neutral-500 hover:text-neutral-700 underline"
          >
            Clear filter
          </button>
        </div>
      )}

      {isLoading ? (
        <p className="text-neutral-500">Loading rentals…</p>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center text-neutral-500">
            No rentals in the pipeline{statusFilter !== "all" ? " for this stage" : ""}.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((rental: Rental) => {
            const cfg = STATUS_CONFIG[rental.status as PipelineStatus];
            if (!cfg) return null;
            const Icon = cfg.icon;
            const isLate =
              rental.status === "active" &&
              new Date(rental.endDate) < new Date();

            return (
              <Card key={rental.id} className={isLate ? "border-red-300" : ""}>
                <CardContent className="p-5">
                  <div className="flex items-center gap-4">
                    <div className="shrink-0 w-10 h-10 bg-neutral-100 rounded-lg flex items-center justify-center">
                      <Icon className="w-5 h-5 text-neutral-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold">{rental.reference}</p>
                        {isLate && (
                          <Badge className="bg-red-100 text-red-700">
                            <AlertTriangle className="w-3 h-3 mr-1" />
                            Overdue
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-neutral-500 mt-0.5">
                        {rental.startDate} → {rental.endDate} ·{" "}
                        {rental.durationDays}d ·{" "}
                        {formatSar(rental.totalPayableHalalas)}
                      </p>
                    </div>
                    <Badge className={cfg.color}>{cfg.label}</Badge>

                    {cfg.action && (
                      <Button
                        size="sm"
                        onClick={() => handleAction(rental)}
                        disabled={anyLoading}
                        className="bg-amber-500 text-neutral-950 hover:bg-amber-400"
                      >
                        {cfg.actionLabel}
                        <ArrowRight className="w-4 h-4 ml-1" />
                      </Button>
                    )}

                    {rental.status === "under_inspection" && (
                      <>
                        {closingId === rental.id ? (
                          <div className="flex items-center gap-2">
                            <Select value={closeOutcome} onValueChange={setCloseOutcome}>
                              <SelectTrigger className="w-36">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="clean">Clean</SelectItem>
                                <SelectItem value="penalty">Penalty</SelectItem>
                                <SelectItem value="major_damage">Major Damage</SelectItem>
                                <SelectItem value="loss">Loss</SelectItem>
                              </SelectContent>
                            </Select>
                            <Button
                              size="sm"
                              onClick={() =>
                                closeMut.mutate({ id: rental.id, outcome: closeOutcome })
                              }
                              disabled={anyLoading}
                              className="bg-green-600 text-white hover:bg-green-500"
                            >
                              <CheckCircle2 className="w-4 h-4 mr-1" />
                              Close
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setClosingId(null)}
                            >
                              Cancel
                            </Button>
                          </div>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setClosingId(rental.id)}
                          >
                            Close Rental
                          </Button>
                        )}
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
