import React from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Diamond, Plus, TrendingUp, Package, Wallet, Activity } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { assetsApi, paymentsApi, formatSar, type Asset } from "@/lib/api";

function statusColor(s: string): string {
  if (s === "listed" || s === "rented_out") return "bg-green-100 text-green-700";
  if (s.startsWith("pending")) return "bg-amber-100 text-amber-800";
  if (s === "rejected" || s === "withdrawn") return "bg-red-100 text-red-700";
  return "bg-neutral-200 text-neutral-700";
}

export default function OwnerDashboard() {
  const assetsQuery = useQuery({
    queryKey: ["assets-mine"],
    queryFn: () => assetsApi.mine(),
  });

  const payoutsQuery = useQuery({
    queryKey: ["my-payouts"],
    queryFn: () => paymentsApi.myPayouts(),
  });

  const activityQuery = useQuery({
    queryKey: ["owner-activity"],
    queryFn: () => assetsApi.activity(),
  });

  const assets = assetsQuery.data ?? [];
  const totalValue = assets.reduce(
    (sum, a) => sum + (a.evaluatedValueHalalas ?? 0),
    0
  );
  const activeCount = assets.filter(
    (a) => a.status === "listed" || a.status === "rented_out"
  ).length;
  const totalPayouts = (payoutsQuery.data ?? []).reduce(
    (sum, p) => sum + Number(p.netHalalas ?? 0),
    0
  );

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">Owner dashboard</h1>
          <p className="text-neutral-500 mt-1">
            Your assets under management with MLR
          </p>
        </div>
        <Link href="/owner/submit">
          <Button className="bg-amber-500 text-neutral-950 hover:bg-amber-400">
            <Plus className="w-4 h-4 mr-1.5" />
            Submit new asset
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-3 mb-2 text-neutral-500 text-sm">
              <Diamond className="w-4 h-4" />
              Active assets
            </div>
            <p className="text-3xl font-bold">{activeCount}</p>
            <p className="text-xs text-neutral-500 mt-1">
              of {assets.length} total
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-3 mb-2 text-neutral-500 text-sm">
              <TrendingUp className="w-4 h-4" />
              Portfolio value
            </div>
            <p className="text-3xl font-bold">{formatSar(totalValue)}</p>
            <p className="text-xs text-neutral-500 mt-1">Sum of evaluations</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-3 mb-2 text-neutral-500 text-sm">
              <Wallet className="w-4 h-4" />
              Lifetime payouts
            </div>
            <p className="text-3xl font-bold">{formatSar(totalPayouts)}</p>
            <Link href="/owner/payouts">
              <a className="text-xs text-amber-600 hover:underline mt-1 inline-block">
                View payout history →
              </a>
            </Link>
          </CardContent>
        </Card>
      </div>

      <h2 className="text-xl font-bold mb-4">My assets</h2>
      {assetsQuery.isLoading ? (
        <p className="text-neutral-500">Loading…</p>
      ) : assets.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center text-neutral-500">
            <Package className="w-12 h-12 mx-auto mb-3 text-neutral-300" />
            <p>You haven't submitted any assets yet.</p>
            <Link href="/owner/submit">
              <a className="text-amber-600 hover:underline text-sm mt-2 inline-block">
                Submit your first asset →
              </a>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {assets.map((asset: Asset) => (
            <Link key={asset.id} href={`/owner/assets/${asset.id}`}>
              <a>
                <Card className="hover:shadow-md transition-shadow cursor-pointer h-full">
                  <div className="aspect-video bg-neutral-100 relative flex items-center justify-center">
                    {asset.studioImagesJson?.[0] || asset.submissionImagesJson?.[0] ? (
                      <img
                        src={
                          asset.studioImagesJson[0] ||
                          asset.submissionImagesJson[0]
                        }
                        alt={asset.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Diamond className="w-12 h-12 text-neutral-300" />
                    )}
                    <Badge
                      className={`absolute top-3 right-3 border-0 ${statusColor(
                        asset.status
                      )}`}
                    >
                      {asset.status.replace(/_/g, " ")}
                    </Badge>
                  </div>
                  <CardContent className="p-4">
                    <p className="text-[11px] uppercase tracking-wider text-neutral-500">
                      {asset.brand}
                    </p>
                    <p className="font-semibold mt-0.5 line-clamp-1">
                      {asset.title}
                    </p>
                    <div className="mt-3 flex items-center justify-between text-sm">
                      <span className="text-neutral-500">Daily</span>
                      <span className="font-semibold text-amber-600">
                        {formatSar(asset.dailyRentalPriceHalalas)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-neutral-500">Evaluated</span>
                      <span>{formatSar(asset.evaluatedValueHalalas)}</span>
                    </div>
                  </CardContent>
                </Card>
              </a>
            </Link>
          ))}
        </div>
      )}

      <h2 className="text-xl font-bold mt-10 mb-4 flex items-center gap-2">
        <Activity className="w-5 h-5" />
        Recent activity
      </h2>
      {activityQuery.isLoading ? (
        <p className="text-neutral-500">Loading…</p>
      ) : (activityQuery.data?.activities ?? []).length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-neutral-500">
            No activity yet.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {(activityQuery.data?.activities ?? []).map((item) => (
            <Card key={item.id}>
              <CardContent className="p-4 flex items-center gap-4">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm">
                    {humanizeAction(item.action)}
                  </p>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    {relativeTime(item.createdAt)}
                  </p>
                </div>
                <Badge className="bg-neutral-100 text-neutral-600 border-0 shrink-0">
                  {item.entityType}
                </Badge>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function humanizeAction(action: string): string {
  const map: Record<string, string> = {
    "asset.submit": "Asset submitted",
    "asset.approve": "Asset approved",
    "asset.reject": "Asset rejected",
    "asset.withdraw": "Asset withdrawn",
    "asset.publish": "Asset published to catalog",
    "asset.received_at_warehouse": "Asset received at warehouse",
    "asset.owner_approved_valuation": "Valuation approved by owner",
    "asset.owner_rejected_valuation": "Valuation rejected by owner",
    "rental.create": "Rental created",
    "rental.fulfill": "Rental dispatched",
    "rental.delivered": "Rental delivered",
    "rental.returned": "Rental returned",
    "rental.close_clean": "Rental closed (clean)",
    "rental.close_penalty": "Rental closed with penalty",
    "rental.close_enforcement": "Rental sent to enforcement",
    "rental.cancel": "Rental cancelled",
  };
  return map[action] ?? action.replace(/[._]/g, " ").replace(/^\w/, (c) => c.toUpperCase());
}

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}
