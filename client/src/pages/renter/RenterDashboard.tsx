import React from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import {
  ShoppingBag,
  FileText,
  ShieldCheck,
  BadgeCheck,
  Wallet,
  Clock,
  ArrowRight,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { rentalsApi, paymentsApi, formatSar, type Rental } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";

const STATUS_COLORS: Record<string, string> = {
  pending_risk_review: "bg-yellow-100 text-yellow-800",
  pending_legal_signing: "bg-blue-100 text-blue-800",
  pending_payment: "bg-orange-100 text-orange-800",
  confirmed: "bg-green-100 text-green-800",
  out_for_delivery: "bg-indigo-100 text-indigo-800",
  active: "bg-emerald-100 text-emerald-800",
  return_in_transit: "bg-purple-100 text-purple-800",
  under_inspection: "bg-cyan-100 text-cyan-800",
  closed: "bg-neutral-100 text-neutral-600",
  closed_with_penalty: "bg-red-100 text-red-700",
  in_dispute: "bg-red-100 text-red-800",
  enforcement: "bg-red-200 text-red-900",
  cancelled: "bg-neutral-100 text-neutral-500",
};

function statusLabel(status: string): string {
  return status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function RenterDashboard() {
  const user = getCurrentUser();

  const { data: rentals, isLoading: rentalsLoading } = useQuery({
    queryKey: ["renter-rentals"],
    queryFn: () => rentalsApi.mine(),
  });

  const { data: payments, isLoading: paymentsLoading } = useQuery({
    queryKey: ["renter-payments"],
    queryFn: () => paymentsApi.mine(),
  });

  const activeStatuses = new Set([
    "pending_risk_review",
    "pending_legal_signing",
    "pending_payment",
    "confirmed",
    "out_for_delivery",
    "active",
    "return_in_transit",
    "under_inspection",
  ]);

  const activeRentals = (rentals ?? []).filter((r: Rental) =>
    activeStatuses.has(r.status)
  );
  const totalSpent = (payments ?? [])
    .filter((p) => p.status === "captured")
    .reduce((sum, p) => sum + p.amountHalalas, 0);
  const recentRentals = [...(rentals ?? [])]
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
    .slice(0, 5);

  const isLoading = rentalsLoading || paymentsLoading;

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">
          Welcome back, {user?.fullName?.split(" ")[0] ?? "Renter"}
        </h1>
        <p className="text-neutral-500 mt-1">
          Here's an overview of your rental activity.
        </p>
      </header>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <Card>
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <p className="text-sm text-neutral-500">Active Rentals</p>
              <p className="text-2xl font-bold">
                {isLoading ? "—" : activeRentals.length}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center shrink-0">
              <Wallet className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-neutral-500">Total Spent</p>
              <p className="text-2xl font-bold">
                {isLoading ? "—" : formatSar(totalSpent)}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-neutral-500">Trust Score</p>
              <p className="text-2xl font-bold">{user?.trustScore ?? 0}/100</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 flex items-center gap-4">
            <div
              className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                user?.nafathVerified ? "bg-green-100" : "bg-neutral-100"
              }`}
            >
              <BadgeCheck
                className={`w-5 h-5 ${
                  user?.nafathVerified ? "text-green-600" : "text-neutral-400"
                }`}
              />
            </div>
            <div>
              <p className="text-sm text-neutral-500">Nafath ID</p>
              <p className="text-2xl font-bold">
                {user?.nafathVerified ? "Verified" : "Pending"}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick actions */}
      <div className="flex gap-3 mb-8">
        <Link href="/browse">
          <Button className="bg-amber-500 text-neutral-950 hover:bg-amber-400">
            <ShoppingBag className="w-4 h-4 mr-2" />
            Browse Collection
          </Button>
        </Link>
        <Link href="/my-rentals">
          <Button variant="outline">
            <FileText className="w-4 h-4 mr-2" />
            My Rentals
          </Button>
        </Link>
      </div>

      {/* Recent rentals */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold">Recent Rentals</h2>
          {(rentals ?? []).length > 5 && (
            <Link href="/my-rentals">
              <a className="text-sm text-amber-600 hover:text-amber-500 flex items-center gap-1">
                View all <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </Link>
          )}
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="h-20 rounded-xl bg-neutral-100 animate-pulse"
              />
            ))}
          </div>
        ) : recentRentals.length === 0 ? (
          <Card>
            <CardContent className="p-10 text-center text-neutral-500">
              <ShoppingBag className="w-10 h-10 mx-auto mb-3 text-neutral-300" />
              <p className="font-medium">No rentals yet</p>
              <p className="text-sm mt-1">
                Browse our collection to rent your first luxury item.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {recentRentals.map((rental) => (
              <Link key={rental.id} href={`/my-rentals`}>
                <Card className="hover:shadow-md transition-shadow cursor-pointer">
                  <CardContent className="p-4 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-lg bg-neutral-100 flex items-center justify-center shrink-0">
                        <FileText className="w-5 h-5 text-neutral-400" />
                      </div>
                      <div>
                        <p className="font-medium text-sm">
                          {rental.reference}
                        </p>
                        <p className="text-xs text-neutral-500">
                          {rental.startDate} — {rental.endDate} ·{" "}
                          {rental.durationDays} days
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <p className="text-sm font-semibold text-amber-600">
                        {formatSar(rental.totalPayableHalalas)}
                      </p>
                      <Badge
                        className={
                          STATUS_COLORS[rental.status] ??
                          "bg-neutral-100 text-neutral-600"
                        }
                      >
                        {statusLabel(rental.status)}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
