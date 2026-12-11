import React from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Package, CheckCircle, Clock, AlertCircle, ArrowLeft } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { rentalsApi, formatSar, type Rental } from "@/lib/api";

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

export default function OwnerRentals() {
  const { data, isLoading } = useQuery({
    queryKey: ["rentals-owner-mine"],
    queryFn: () => rentalsApi.ownerMine(),
  });

  const rentals = data ?? [];
  const activeCount = rentals.filter((r) =>
    ["confirmed", "out_for_delivery", "active", "return_in_transit"].includes(r.status)
  ).length;
  const totalEarnings = rentals
    .filter((r) => ["closed", "closed_with_penalty"].includes(r.status))
    .reduce((sum, r) => sum + r.rentalSubtotalHalalas, 0);

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <Link href="/owner">
        <a className="flex items-center gap-2 text-sm text-neutral-500 hover:text-neutral-900 mb-6">
          <ArrowLeft className="w-4 h-4" /> Back to dashboard
        </a>
      </Link>

      <h1 className="text-3xl font-bold mb-2">Rentals on my assets</h1>
      <p className="text-neutral-500 mb-6">
        Track who's renting your items and their status.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <Card>
          <CardContent className="p-5">
            <p className="text-sm text-neutral-500">Total rentals</p>
            <p className="text-2xl font-bold">{rentals.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-sm text-neutral-500">Active now</p>
            <p className="text-2xl font-bold text-green-600">{activeCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-sm text-neutral-500">Completed earnings</p>
            <p className="text-2xl font-bold text-amber-600">{formatSar(totalEarnings)}</p>
          </CardContent>
        </Card>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-28 rounded-xl bg-neutral-100 animate-pulse" />
          ))}
        </div>
      ) : rentals.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center text-neutral-500">
            <Package className="w-12 h-12 mx-auto mb-3 text-neutral-300" />
            <p>No one has rented your assets yet.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {rentals.map((r: Rental) => (
            <Card key={r.id} className="hover:shadow-sm transition-shadow">
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2">
                      <p className="font-mono text-xs text-neutral-500">{r.reference}</p>
                      <Badge className={`${STATUS_COLOR[r.status] ?? "bg-neutral-200 text-neutral-700"} border-0`}>
                        {r.status.replace(/_/g, " ")}
                      </Badge>
                    </div>
                    <p className="text-sm">
                      <span className="font-semibold">{r.startDate}</span>
                      <span className="text-neutral-400 mx-1">→</span>
                      <span className="font-semibold">{r.endDate}</span>
                      <span className="text-neutral-500 ml-2">({r.durationDays} days)</span>
                    </p>
                    <div className="flex gap-4 mt-2 text-xs text-neutral-500">
                      {r.deliveredAt && <span>Delivered: {new Date(r.deliveredAt).toLocaleDateString()}</span>}
                      {r.returnedAt && <span>Returned: {new Date(r.returnedAt).toLocaleDateString()}</span>}
                      {r.closedAt && <span>Closed: {new Date(r.closedAt).toLocaleDateString()}</span>}
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-neutral-500 uppercase">Rental revenue</p>
                    <p className="font-bold text-lg">{formatSar(r.rentalSubtotalHalalas)}</p>
                    <p className="text-[11px] text-neutral-400">
                      Total: {formatSar(r.totalPayableHalalas)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
