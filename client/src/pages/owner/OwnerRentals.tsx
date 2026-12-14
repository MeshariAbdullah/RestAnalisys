import React from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Package, CheckCircle, Clock, AlertCircle, ChevronRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { rentalsApi, formatSar } from "@/lib/api";

const STATUS_META: Record<string, { color: string; icon: typeof Clock }> = {
  pending_legal_signing: { color: "bg-amber-100 text-amber-800", icon: Clock },
  pending_payment: { color: "bg-amber-100 text-amber-800", icon: Clock },
  confirmed: { color: "bg-blue-100 text-blue-700", icon: CheckCircle },
  out_for_delivery: { color: "bg-blue-100 text-blue-700", icon: Package },
  active: { color: "bg-green-100 text-green-700", icon: CheckCircle },
  return_in_transit: { color: "bg-blue-100 text-blue-700", icon: Package },
  under_inspection: { color: "bg-amber-100 text-amber-800", icon: Clock },
  closed: { color: "bg-green-100 text-green-700", icon: CheckCircle },
  closed_with_penalty: { color: "bg-red-100 text-red-700", icon: AlertCircle },
  in_dispute: { color: "bg-red-100 text-red-700", icon: AlertCircle },
  enforcement: { color: "bg-red-100 text-red-700", icon: AlertCircle },
  cancelled: { color: "bg-neutral-200 text-neutral-600", icon: AlertCircle },
};

function StatusBadge({ status }: { status: string }) {
  const meta = STATUS_META[status] ?? { color: "bg-neutral-100", icon: Clock };
  const Icon = meta.icon;
  return (
    <Badge className={`${meta.color} hover:${meta.color} border-0`}>
      <Icon className="w-3 h-3 mr-1" />
      {status.replace(/_/g, " ")}
    </Badge>
  );
}

interface OwnerRental {
  id: number;
  reference: string;
  assetId: number;
  status: string;
  startDate: string;
  endDate: string;
  durationDays: number;
  totalPayableHalalas: number;
  assetTitle?: string;
  assetBrand?: string;
  createdAt: string;
}

export default function OwnerRentals() {
  const { data, isLoading } = useQuery({
    queryKey: ["rentals-mine"],
    queryFn: () => rentalsApi.mine(),
  });

  const rentals = (data ?? []) as OwnerRental[];
  const active = rentals.filter((r) =>
    ["active", "out_for_delivery", "confirmed"].includes(r.status)
  );
  const completed = rentals.filter((r) =>
    ["closed", "closed_with_penalty"].includes(r.status)
  );

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <h1 className="text-3xl font-bold mb-2">Asset Rentals</h1>
      <p className="text-neutral-500 mb-6">
        Track all rentals for your assets on the platform.
      </p>

      <div className="grid grid-cols-3 gap-4 mb-8">
        <Card>
          <CardContent className="p-5 text-center">
            <p className="text-3xl font-bold">{rentals.length}</p>
            <p className="text-sm text-neutral-500">Total</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 text-center">
            <p className="text-3xl font-bold text-green-600">{active.length}</p>
            <p className="text-sm text-neutral-500">Active</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 text-center">
            <p className="text-3xl font-bold text-neutral-500">{completed.length}</p>
            <p className="text-sm text-neutral-500">Completed</p>
          </CardContent>
        </Card>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-24 rounded-xl bg-neutral-100 animate-pulse" />
          ))}
        </div>
      ) : rentals.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center text-neutral-500">
            <Package className="w-12 h-12 mx-auto mb-3 text-neutral-300" />
            <p>No rentals yet for your assets.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {rentals.map((r) => (
            <Link key={r.id} href={`/rentals/${r.id}`}>
              <a className="block">
                <Card className="hover:shadow-md transition-shadow cursor-pointer">
                  <CardContent className="p-5">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-mono text-xs text-neutral-500">{r.reference}</p>
                          <StatusBadge status={r.status} />
                        </div>
                        {r.assetTitle && (
                          <p className="font-semibold mt-1">
                            {r.assetBrand && <span className="text-neutral-500 font-normal">{r.assetBrand} · </span>}
                            {r.assetTitle}
                          </p>
                        )}
                        <p className="text-sm text-neutral-500 mt-0.5">
                          {r.startDate} → {r.endDate} ({r.durationDays} days)
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <p className="font-bold">{formatSar(r.totalPayableHalalas)}</p>
                        </div>
                        <ChevronRight className="w-5 h-5 text-neutral-400" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </a>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
