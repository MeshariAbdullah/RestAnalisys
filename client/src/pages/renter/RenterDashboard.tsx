import React from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import {
  ShoppingBag,
  FileText,
  Shield,
  TrendingUp,
  Star,
  Clock,
  CheckCircle,
  AlertTriangle,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { rentalsApi, paymentsApi, formatSar, type Rental, type User } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";

function statusCategory(status: string): "active" | "pending" | "closed" | "problem" {
  if (["active", "out_for_delivery", "return_in_transit"].includes(status)) return "active";
  if (["pending_risk_review", "pending_legal_signing", "pending_payment", "confirmed"].includes(status)) return "pending";
  if (["in_dispute", "enforcement", "cancelled"].includes(status)) return "problem";
  return "closed";
}

function riskCategoryLabel(cat: string) {
  switch (cat) {
    case "low": return { label: "Low Risk", color: "bg-green-100 text-green-800" };
    case "medium": return { label: "Medium Risk", color: "bg-amber-100 text-amber-800" };
    case "high": return { label: "High Risk", color: "bg-orange-100 text-orange-800" };
    case "ultra_high": return { label: "Very High Risk", color: "bg-red-100 text-red-800" };
    default: return { label: cat, color: "bg-neutral-100 text-neutral-800" };
  }
}

export default function RenterDashboard() {
  const user: User | null = getCurrentUser();

  const { data: rentals, isLoading: rentalsLoading } = useQuery({
    queryKey: ["rentals-mine"],
    queryFn: () => rentalsApi.mine(),
  });

  const { data: payments, isLoading: paymentsLoading } = useQuery({
    queryKey: ["payments-mine"],
    queryFn: () => paymentsApi.mine(),
  });

  const activeRentals = rentals?.filter((r) => statusCategory(r.status) === "active") ?? [];
  const pendingRentals = rentals?.filter((r) => statusCategory(r.status) === "pending") ?? [];
  const completedRentals = rentals?.filter((r) => statusCategory(r.status) === "closed") ?? [];
  const problemRentals = rentals?.filter((r) => statusCategory(r.status) === "problem") ?? [];

  const totalSpent = payments
    ?.filter((p) => p.status === "captured")
    .reduce((sum, p) => sum + p.amountHalalas, 0) ?? 0;

  const trustScore = user?.trustScore ?? 50;
  const riskMeta = riskCategoryLabel(user?.riskCategory ?? "medium");

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Welcome back, {user?.fullName?.split(" ")[0] ?? "Renter"}</h1>
        <p className="text-neutral-500 mt-1">Your rental activity at a glance.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-2 text-sm text-neutral-500 mb-2">
              <Clock className="w-4 h-4" /> Active Rentals
            </div>
            <p className="text-3xl font-bold">{rentalsLoading ? "…" : activeRentals.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-2 text-sm text-neutral-500 mb-2">
              <CheckCircle className="w-4 h-4" /> Completed
            </div>
            <p className="text-3xl font-bold">{rentalsLoading ? "…" : completedRentals.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-2 text-sm text-neutral-500 mb-2">
              <TrendingUp className="w-4 h-4" /> Total Spent
            </div>
            <p className="text-3xl font-bold">{paymentsLoading ? "…" : formatSar(totalSpent)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-2 text-sm text-neutral-500 mb-2">
              <Star className="w-4 h-4" /> Trust Score
            </div>
            <div className="flex items-center gap-3">
              <p className="text-3xl font-bold">{trustScore}</p>
              <Badge className={`${riskMeta.color} border-0 text-xs`}>{riskMeta.label}</Badge>
            </div>
            <Progress value={trustScore} className="mt-2 h-2" />
          </CardContent>
        </Card>
      </div>

      {user && !user.nafathVerified && (
        <Card className="mb-8 border-amber-200 bg-amber-50">
          <CardContent className="p-5 flex items-start gap-4">
            <Shield className="w-8 h-8 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-amber-900">Verify your identity with Nafath</p>
              <p className="text-sm text-amber-700 mt-1">
                Identity verification is required before you can rent items. Complete
                your Nafath verification to unlock the full platform.
              </p>
              <Link href="/profile">
                <a className="text-sm text-amber-800 font-medium hover:underline mt-2 inline-block">
                  Go to Profile →
                </a>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}

      {problemRentals.length > 0 && (
        <div className="mb-8">
          <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-red-500" /> Needs Attention
          </h2>
          <div className="space-y-3">
            {problemRentals.map((r) => (
              <RentalCard key={r.id} rental={r} accent="red" />
            ))}
          </div>
        </div>
      )}

      {activeRentals.length > 0 && (
        <div className="mb-8">
          <h2 className="text-lg font-semibold mb-3">Active Rentals</h2>
          <div className="space-y-3">
            {activeRentals.map((r) => (
              <RentalCard key={r.id} rental={r} accent="green" />
            ))}
          </div>
        </div>
      )}

      {pendingRentals.length > 0 && (
        <div className="mb-8">
          <h2 className="text-lg font-semibold mb-3">Pending</h2>
          <div className="space-y-3">
            {pendingRentals.map((r) => (
              <RentalCard key={r.id} rental={r} accent="amber" />
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Link href="/browse">
          <a>
            <Card className="hover:shadow-md transition-shadow cursor-pointer h-full">
              <CardContent className="p-6 flex items-center gap-4">
                <ShoppingBag className="w-10 h-10 text-amber-500" />
                <div>
                  <p className="font-semibold">Browse Catalog</p>
                  <p className="text-sm text-neutral-500">Discover luxury items available for rent</p>
                </div>
              </CardContent>
            </Card>
          </a>
        </Link>
        <Link href="/my-rentals">
          <a>
            <Card className="hover:shadow-md transition-shadow cursor-pointer h-full">
              <CardContent className="p-6 flex items-center gap-4">
                <FileText className="w-10 h-10 text-blue-500" />
                <div>
                  <p className="font-semibold">View All Rentals</p>
                  <p className="text-sm text-neutral-500">Full history of your rental contracts</p>
                </div>
              </CardContent>
            </Card>
          </a>
        </Link>
      </div>
    </div>
  );
}

function RentalCard({ rental, accent }: { rental: Rental; accent: "green" | "amber" | "red" }) {
  const accentColors = {
    green: "border-l-green-500",
    amber: "border-l-amber-500",
    red: "border-l-red-500",
  };

  return (
    <Card className={`border-l-4 ${accentColors[accent]}`}>
      <CardContent className="p-4 flex items-center justify-between gap-4 flex-wrap">
        <div className="min-w-0">
          <p className="font-mono text-xs text-neutral-400">{rental.reference}</p>
          <p className="text-sm font-medium mt-0.5">
            {rental.startDate} → {rental.endDate}
            <span className="text-neutral-500 font-normal ml-2">({rental.durationDays}d)</span>
          </p>
        </div>
        <div className="flex items-center gap-4">
          <Badge variant="outline" className="text-xs">
            {rental.status.replace(/_/g, " ")}
          </Badge>
          <p className="font-semibold text-sm">{formatSar(rental.totalPayableHalalas)}</p>
        </div>
      </CardContent>
    </Card>
  );
}
