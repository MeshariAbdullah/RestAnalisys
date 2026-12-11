import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Receipt, TrendingUp, CreditCard } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { adminApi, formatSar } from "@/lib/api";

export default function FinancialOverview() {
  const [paymentFilter, setPaymentFilter] = useState<string>("all");

  const kpisQuery = useQuery({
    queryKey: ["admin-kpis"],
    queryFn: () => adminApi.kpis(),
  });

  const trendQuery = useQuery({
    queryKey: ["revenue-trend"],
    queryFn: () => adminApi.revenueTrend(),
  });

  const paymentsQuery = useQuery({
    queryKey: ["admin-payments"],
    queryFn: () => adminApi.payments(),
  });

  const kpis = kpisQuery.data;
  const trend = trendQuery.data ?? [];
  const allPayments = paymentsQuery.data ?? [];
  const filteredPayments = paymentFilter === "all"
    ? allPayments
    : allPayments.filter((p) => p.status === paymentFilter);
  const maxTotal = Math.max(
    ...trend.map((t) => Number(t.total_halalas ?? 0)),
    1
  );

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
      <Card>
        <CardContent className="p-6">
          {trend.length === 0 ? (
            <p className="text-neutral-500 text-sm">No recent rentals.</p>
          ) : (
            <div className="space-y-2">
              {trend.map((t) => {
                const pct = (Number(t.total_halalas) / maxTotal) * 100;
                return (
                  <div
                    key={t.day}
                    className="flex items-center gap-3 text-sm"
                  >
                    <span className="w-24 text-neutral-500 shrink-0">
                      {new Date(t.day).toLocaleDateString()}
                    </span>
                    <div className="flex-1 h-6 bg-neutral-100 rounded">
                      <div
                        className="h-full bg-amber-500 rounded"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-24 text-right font-mono">
                      {formatSar(Number(t.total_halalas))}
                    </span>
                    <span className="w-16 text-right text-xs text-neutral-500">
                      {t.rentals} rentals
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
      {/* Payments table */}
      <Card className="mt-8">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-amber-500" />
              All payments
            </CardTitle>
            <div className="flex gap-2">
              {["all", "captured", "pending", "refunded"].map((f) => (
                <button
                  key={f}
                  onClick={() => setPaymentFilter(f)}
                  className={`px-3 py-1 text-xs rounded-full border ${
                    paymentFilter === f
                      ? "bg-neutral-900 text-white border-neutral-900"
                      : "text-neutral-600 border-neutral-300 hover:bg-neutral-100"
                  }`}
                >
                  {f === "all" ? "All" : f.charAt(0).toUpperCase() + f.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {paymentsQuery.isLoading ? (
            <p className="text-neutral-500 text-sm">Loading…</p>
          ) : filteredPayments.length === 0 ? (
            <p className="text-neutral-400 text-sm text-center py-8">No payments found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-neutral-500 border-b">
                    <th className="pb-2 font-medium">ID</th>
                    <th className="pb-2 font-medium">Type</th>
                    <th className="pb-2 font-medium">Status</th>
                    <th className="pb-2 font-medium text-right">Amount</th>
                    <th className="pb-2 font-medium">Gateway</th>
                    <th className="pb-2 font-medium">Invoice</th>
                    <th className="pb-2 font-medium">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPayments.slice(0, 50).map((p) => (
                    <tr key={p.id} className="border-b last:border-0 hover:bg-neutral-50">
                      <td className="py-2 font-mono text-xs text-neutral-500">#{p.id}</td>
                      <td className="py-2">{p.type.replace(/_/g, " ")}</td>
                      <td className="py-2">
                        <Badge className={`border-0 text-[10px] ${
                          p.status === "captured" ? "bg-green-100 text-green-700" :
                          p.status === "refunded" ? "bg-blue-100 text-blue-700" :
                          "bg-amber-100 text-amber-700"
                        }`}>
                          {p.status}
                        </Badge>
                      </td>
                      <td className="py-2 text-right font-semibold">{formatSar(p.amountHalalas)}</td>
                      <td className="py-2 text-neutral-500">{p.gateway}</td>
                      <td className="py-2 font-mono text-xs">{p.invoiceNumber ?? "—"}</td>
                      <td className="py-2 text-neutral-500 text-xs">{new Date(p.createdAt).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredPayments.length > 50 && (
                <p className="text-xs text-neutral-400 text-center mt-3">
                  Showing 50 of {filteredPayments.length} payments.
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
