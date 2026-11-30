import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Package, ChevronRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { rentalsApi, formatSar, type Rental } from "@/lib/api";
import { getStatusLabel, getStatusColor, getStatusIcon } from "@/lib/utils";

export default function MyRentals() {
  const { data, isLoading } = useQuery({
    queryKey: ["rentals-mine"],
    queryFn: () => rentalsApi.mine(),
  });

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <h1 className="text-3xl font-bold mb-2">My Rentals</h1>
      <p className="text-neutral-500 mb-8">
        Track contracts, shipments and returns.
      </p>

      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-32 rounded-xl bg-neutral-100 animate-pulse"
            />
          ))}
        </div>
      ) : !data || data.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center text-neutral-500">
            <Package className="w-12 h-12 mx-auto mb-3 text-neutral-300" />
            <p>You haven't rented anything yet.</p>
            <a
              href="/browse"
              className="text-amber-600 hover:underline text-sm mt-2 inline-block"
            >
              Browse the collection →
            </a>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {data.map((r: Rental) => (
            <Link key={r.id} href={`/my-rentals/${r.id}`}>
              <a className="block">
                <Card className="hover:border-amber-300 hover:shadow-md transition-all cursor-pointer">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between gap-6 flex-wrap">
                      <div className="flex-1 min-w-0">
                        <p className="font-mono text-xs text-neutral-500">
                          {r.reference}
                        </p>
                        <p className="font-semibold mt-1">
                          {r.startDate} → {r.endDate}{" "}
                          <span className="text-neutral-500 font-normal">
                            ({r.durationDays} days)
                          </span>
                        </p>
                        <div className="mt-3">
                          <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${getStatusColor(r.status)}`}>
                            {getStatusIcon(r.status)} {getStatusLabel(r.status)}
                          </span>
                        </div>
                      </div>
                      <div className="text-right flex items-center gap-3">
                        <div>
                          <p className="text-xs text-neutral-500 uppercase">Total</p>
                          <p className="font-bold text-lg">
                            {formatSar(r.totalPayableHalalas)}
                          </p>
                          <p className="text-[11px] text-neutral-500 mt-1">
                            Commitment {formatSar(r.legalCommitmentHalalas)} (
                            {r.legalCommitmentPct}%)
                          </p>
                        </div>
                        <ChevronRight className="w-5 h-5 text-neutral-300" />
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
