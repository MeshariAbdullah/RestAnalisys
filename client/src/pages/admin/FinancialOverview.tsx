import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Receipt, TrendingUp, Wallet, CheckCircle } from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  adminApi,
  rentalsApi,
  paymentsApi,
  formatSar,
  halalasToSar,
  type Rental,
} from "@/lib/api";

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="bg-white border border-neutral-200 rounded-lg shadow-lg p-3 text-sm">
      <p className="font-semibold mb-1">{label}</p>
      <p>Revenue: {formatSar(Number(d.total_halalas))}</p>
      <p className="text-neutral-500">{d.rentals} rentals</p>
    </div>
  );
}

export default function FinancialOverview() {
  const qc = useQueryClient();
  const [releasing, setReleasing] = useState<number | null>(null);
  const [released, setReleased] = useState<Set<number>>(new Set());
  const [error, setError] = useState<string | null>(null);

  const kpisQuery = useQuery({
    queryKey: ["admin-kpis"],
    queryFn: () => adminApi.kpis(),
  });

  const trendQuery = useQuery({
    queryKey: ["revenue-trend"],
    queryFn: () => adminApi.revenueTrend(),
  });

  const rentalsQuery = useQuery({
    queryKey: ["all-rentals"],
    queryFn: () => rentalsApi.list(),
  });

  const kpis = kpisQuery.data;
  const trend = (trendQuery.data ?? []).map((t) => ({
    ...t,
    day_label: new Date(t.day).toLocaleDateString("en-SA", {
      month: "short",
      day: "numeric",
    }),
    sar: halalasToSar(Number(t.total_halalas ?? 0)),
  }));

  const closedRentals = (rentalsQuery.data ?? []).filter(
    (r: Rental) =>
      (r.status === "closed" || r.status === "closed_with_penalty") &&
      !released.has(r.id)
  );

  async function releasePayout(rentalId: number) {
    setReleasing(rentalId);
    setError(null);
    try {
      await paymentsApi.releasePayout(rentalId);
      setReleased((prev) => new Set(prev).add(rentalId));
      await qc.invalidateQueries({ queryKey: ["all-rentals"] });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setReleasing(null);
    }
  }

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <h1 className="text-3xl font-bold mb-2">Financial overview</h1>
      <p className="text-neutral-500 mb-8">
        Revenue, fees and VAT across all confirmed rentals.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <Card className="bg-gradient-to-br from-amber-500/10 to-neutral-50">
          <CardContent className="p-6">
            <div className="flex items-center gap-2 text-sm text-neutral-500 mb-2">
              <TrendingUp className="w-4 h-4" />
              Gross revenue
            </div>
            <p className="text-3xl font-bold">
              {formatSar(kpis?.revenue.rentalSubtotalHalalas)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-2 text-sm text-neutral-500 mb-2">
              <Receipt className="w-4 h-4" />
              Platform fees
            </div>
            <p className="text-3xl font-bold text-amber-600">
              {formatSar(kpis?.revenue.platformFeeHalalas)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-2 text-sm text-neutral-500 mb-2">
              <Receipt className="w-4 h-4" />
              VAT collected (15%)
            </div>
            <p className="text-3xl font-bold">
              {formatSar(kpis?.revenue.vatHalalas)}
            </p>
          </CardContent>
        </Card>
      </div>

      <h2 className="text-lg font-semibold mb-3">Last 30 days</h2>
      <Card className="mb-8">
        <CardContent className="p-6">
          {trend.length === 0 ? (
            <p className="text-neutral-500 text-sm">No recent rentals.</p>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
                <XAxis
                  dataKey="day_label"
                  tick={{ fontSize: 12, fill: "#737373" }}
                />
                <YAxis
                  tickFormatter={(v: number) => `${v.toLocaleString()} SAR`}
                  tick={{ fontSize: 12, fill: "#737373" }}
                  width={100}
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="sar" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
        <Wallet className="w-5 h-5 text-amber-500" />
        Pending payouts
      </h2>

      {error && (
        <div className="mb-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded p-3">
          {error}
        </div>
      )}

      {rentalsQuery.isLoading ? (
        <p className="text-neutral-500">Loading…</p>
      ) : closedRentals.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-neutral-500">
            <CheckCircle className="w-10 h-10 mx-auto mb-3 text-green-400" />
            All payouts released — nothing pending.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {closedRentals.map((r: Rental) => (
            <Card key={r.id}>
              <CardContent className="p-5 flex items-center gap-4">
                <div className="flex-1 min-w-0">
                  <p className="font-semibold">
                    {r.reference}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge
                      className={
                        r.status === "closed"
                          ? "bg-green-100 text-green-700 border-0"
                          : "bg-amber-100 text-amber-800 border-0"
                      }
                    >
                      {r.status.replace(/_/g, " ")}
                    </Badge>
                    <span className="text-sm text-neutral-500">
                      Total: {formatSar(r.totalPayableHalalas)}
                    </span>
                  </div>
                </div>
                <Button
                  onClick={() => releasePayout(r.id)}
                  disabled={releasing === r.id}
                  className="bg-amber-500 text-neutral-950 hover:bg-amber-400"
                >
                  {releasing === r.id ? "Releasing…" : "Release payout"}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
