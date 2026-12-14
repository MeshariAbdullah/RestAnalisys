import React from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import {
  ShoppingBag,
  Clock,
  CheckCircle,
  AlertTriangle,
  ArrowRight,
  FileSignature,
  CreditCard,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { rentalsApi, paymentsApi, formatSar, type Rental } from "@/lib/api";

function statusBadge(status: string) {
  const map: Record<string, { className: string; label: string }> = {
    pending_legal_signing: { className: "bg-amber-100 text-amber-700", label: "Awaiting signature" },
    pending_payment: { className: "bg-blue-100 text-blue-700", label: "Awaiting payment" },
    confirmed: { className: "bg-indigo-100 text-indigo-700", label: "Confirmed" },
    out_for_delivery: { className: "bg-purple-100 text-purple-700", label: "Out for delivery" },
    active: { className: "bg-green-100 text-green-700", label: "Active" },
    return_in_transit: { className: "bg-orange-100 text-orange-700", label: "Return in transit" },
    closed: { className: "bg-neutral-200 text-neutral-600", label: "Closed" },
    in_dispute: { className: "bg-red-100 text-red-700", label: "In dispute" },
  };
  const m = map[status] ?? { className: "bg-neutral-100 text-neutral-700", label: status.replace(/_/g, " ") };
  return <Badge className={`border-0 ${m.className}`}>{m.label}</Badge>;
}

export default function RenterDashboard() {
  const rentalsQuery = useQuery({
    queryKey: ["my-rentals"],
    queryFn: () => rentalsApi.mine(),
  });

  const paymentsQuery = useQuery({
    queryKey: ["my-payments"],
    queryFn: () => paymentsApi.mine(),
  });

  const rentals = rentalsQuery.data ?? [];
  const payments = paymentsQuery.data ?? [];

  const activeRentals = rentals.filter((r) =>
    ["active", "out_for_delivery", "confirmed"].includes(r.status)
  );
  const pendingAction = rentals.filter((r) =>
    ["pending_legal_signing", "pending_payment"].includes(r.status)
  );
  const totalSpent = payments
    .filter((p) => p.status === "captured")
    .reduce((sum, p) => sum + p.amountHalalas, 0);

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">My rentals</h1>
          <p className="text-neutral-500 mt-1">
            Track your luxury rentals and upcoming commitments.
          </p>
        </div>
        <Link href="/browse">
          <Button className="bg-amber-500 text-neutral-950 hover:bg-amber-400">
            <ShoppingBag className="w-4 h-4 mr-1.5" />
            Browse collection
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-2 text-sm text-neutral-500 mb-2">
              <Clock className="w-4 h-4" />
              Active rentals
            </div>
            <p className="text-3xl font-bold">{activeRentals.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-2 text-sm text-neutral-500 mb-2">
              <AlertTriangle className="w-4 h-4" />
              Needs your action
            </div>
            <p className="text-3xl font-bold text-amber-600">
              {pendingAction.length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-2 text-sm text-neutral-500 mb-2">
              <CreditCard className="w-4 h-4" />
              Total spent
            </div>
            <p className="text-3xl font-bold">{formatSar(totalSpent)}</p>
          </CardContent>
        </Card>
      </div>

      {pendingAction.length > 0 && (
        <div className="mb-8">
          <h2 className="text-lg font-bold mb-3 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-500" />
            Action required
          </h2>
          <div className="space-y-2">
            {pendingAction.map((rental) => (
              <Link key={rental.id} href={`/rentals/${rental.id}`}>
                <a className="block">
                  <Card className="border-amber-200 bg-amber-50/50 hover:shadow-sm transition-shadow cursor-pointer">
                    <CardContent className="p-4 flex items-center gap-4">
                      <div className="flex-1">
                        <p className="font-medium">{rental.reference}</p>
                        <p className="text-sm text-neutral-500">
                          {rental.startDate} — {rental.endDate}
                        </p>
                      </div>
                      {statusBadge(rental.status)}
                      <Button size="sm" variant="outline" tabIndex={-1}>
                        {rental.status === "pending_legal_signing" ? (
                          <>
                            <FileSignature className="w-3 h-3 mr-1" /> Sign
                          </>
                        ) : (
                          <>
                            <CreditCard className="w-3 h-3 mr-1" /> Pay
                          </>
                        )}
                      </Button>
                    </CardContent>
                  </Card>
                </a>
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-bold">Recent rentals</h2>
        <Link href="/my-rentals">
          <a className="text-sm text-amber-600 hover:underline flex items-center gap-1">
            View all <ArrowRight className="w-3 h-3" />
          </a>
        </Link>
      </div>

      {rentalsQuery.isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-16 rounded-lg bg-neutral-100 animate-pulse" />
          ))}
        </div>
      ) : rentals.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center text-neutral-500">
            <ShoppingBag className="w-12 h-12 mx-auto mb-3 text-neutral-300" />
            <p>You haven't rented anything yet.</p>
            <Link href="/browse">
              <a className="text-amber-600 hover:underline text-sm mt-2 inline-block">
                Browse the collection →
              </a>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {rentals.slice(0, 10).map((rental: Rental) => (
            <Link key={rental.id} href={`/rentals/${rental.id}`}>
              <a className="block">
                <Card className="hover:bg-neutral-50/50 hover:shadow-sm transition-all cursor-pointer">
                  <CardContent className="p-4 flex items-center gap-4">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium">{rental.reference}</p>
                      <p className="text-sm text-neutral-500">
                        {rental.startDate} — {rental.endDate} ({rental.durationDays}d)
                      </p>
                    </div>
                    <p className="text-sm font-semibold">
                      {formatSar(rental.totalPayableHalalas)}
                    </p>
                    {statusBadge(rental.status)}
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
