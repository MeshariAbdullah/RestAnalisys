import React from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Diamond,
  Watch,
  Shirt,
  Gem,
  Sparkles,
  Box,
  MapPin,
  Calendar,
  Shield,
  ClipboardCheck,
  Receipt,
  Image,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  assetsApi,
  inspectionsApi,
  operationsApi,
  formatSar,
  type Asset,
  type Inspection,
} from "@/lib/api";

const STATUS_COLORS: Record<string, string> = {
  pending_approval: "bg-amber-100 text-amber-700",
  in_inspection: "bg-orange-100 text-orange-700",
  inspection_reported: "bg-purple-100 text-purple-700",
  ready_for_listing: "bg-indigo-100 text-indigo-700",
  listed: "bg-green-100 text-green-700",
  rented_out: "bg-blue-100 text-blue-700",
  suspended: "bg-red-100 text-red-700",
  retired: "bg-neutral-200 text-neutral-600",
};

const CATEGORY_ICONS: Record<string, typeof Diamond> = {
  handbag: Diamond,
  watch: Watch,
  dress: Shirt,
  jewelry: Gem,
  accessory: Sparkles,
  other: Box,
};

const GRADE_COLORS: Record<string, string> = {
  A: "bg-green-100 text-green-700",
  B: "bg-blue-100 text-blue-700",
  C: "bg-amber-100 text-amber-700",
  D: "bg-red-100 text-red-700",
};

export default function AssetProfile({ id }: { id: number }) {
  const assetQuery = useQuery({
    queryKey: ["admin-asset", id],
    queryFn: () => assetsApi.get(id),
  });

  const inspectionsQuery = useQuery({
    queryKey: ["asset-inspections", id],
    queryFn: () => inspectionsApi.forAsset(id),
  });

  const movementsQuery = useQuery({
    queryKey: ["asset-movements", id],
    queryFn: () => operationsApi.movements(id),
  });

  if (assetQuery.isLoading) {
    return (
      <div className="p-8 max-w-5xl mx-auto">
        <div className="h-64 rounded-xl bg-neutral-100 animate-pulse" />
      </div>
    );
  }

  if (assetQuery.error || !assetQuery.data) {
    return (
      <div className="p-8 max-w-5xl mx-auto">
        <p className="text-red-600">Failed to load asset.</p>
        <Link href="/ops/inventory">
          <Button variant="outline" className="mt-4">
            <ArrowLeft className="w-4 h-4 mr-2" /> Back to inventory
          </Button>
        </Link>
      </div>
    );
  }

  const asset: Asset = assetQuery.data;
  const inspectionsList: Inspection[] = inspectionsQuery.data ?? [];
  const movements = movementsQuery.data ?? [];
  const CatIcon = CATEGORY_ICONS[asset.category] ?? Box;
  const images = [
    ...(asset.studioImagesJson ?? []),
    ...(asset.submissionImagesJson ?? []),
  ];

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start gap-4">
        <Link href="/ops/inventory">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="w-4 h-4 mr-1" /> Back
          </Button>
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-2 text-sm text-neutral-500 mb-1">
            <CatIcon className="w-4 h-4" />
            {asset.category} · #{asset.id}
          </div>
          <h1 className="text-2xl font-bold">{asset.brand} — {asset.title}</h1>
          {asset.model && (
            <p className="text-neutral-500 mt-0.5">{asset.model}</p>
          )}
        </div>
        <Badge className={`${STATUS_COLORS[asset.status] ?? "bg-neutral-100"} border-0 text-sm px-3 py-1`}>
          {asset.status.replace(/_/g, " ")}
        </Badge>
      </div>

      {/* Images */}
      {images.length > 0 && (
        <div className="flex gap-3 overflow-x-auto pb-2">
          {images.slice(0, 6).map((src, i) => (
            <div
              key={i}
              className="w-32 h-32 rounded-lg bg-neutral-100 overflow-hidden shrink-0"
            >
              <img src={src} alt="" className="w-full h-full object-cover" />
            </div>
          ))}
          {images.length > 6 && (
            <div className="w-32 h-32 rounded-lg bg-neutral-100 flex items-center justify-center shrink-0 text-sm text-neutral-500">
              <Image className="w-5 h-5 mr-1" />
              +{images.length - 6}
            </div>
          )}
        </div>
      )}

      {/* Key Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-neutral-500 uppercase">Owner declared</p>
            <p className="text-lg font-bold mt-1">
              {formatSar(asset.ownerDeclaredValueHalalas)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-neutral-500 uppercase">Evaluated value</p>
            <p className="text-lg font-bold mt-1">
              {asset.evaluatedValueHalalas
                ? formatSar(asset.evaluatedValueHalalas)
                : "Pending"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-neutral-500 uppercase">Daily price</p>
            <p className="text-lg font-bold mt-1">
              {asset.dailyRentalPriceHalalas
                ? formatSar(asset.dailyRentalPriceHalalas)
                : "Not set"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-neutral-500 uppercase">Risk category</p>
            <p className="text-lg font-bold mt-1 capitalize">
              {asset.riskCategory ?? "—"}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Asset Details */}
        <Card>
          <CardContent className="p-6 space-y-3">
            <h2 className="font-semibold flex items-center gap-2">
              <Diamond className="w-4 h-4" /> Details
            </h2>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-neutral-500">Category</p>
                <p className="font-medium capitalize">{asset.category}</p>
              </div>
              <div>
                <p className="text-neutral-500">Brand</p>
                <p className="font-medium">{asset.brand}</p>
              </div>
              {asset.model && (
                <div>
                  <p className="text-neutral-500">Model</p>
                  <p className="font-medium">{asset.model}</p>
                </div>
              )}
              <div>
                <p className="text-neutral-500">Owner ID</p>
                <p className="font-mono font-medium">#{asset.ownerId}</p>
              </div>
              {asset.warehouseLocationCode && (
                <div>
                  <p className="text-neutral-500">Warehouse</p>
                  <div className="flex items-center gap-1 font-medium">
                    <MapPin className="w-3 h-3" />
                    {asset.warehouseLocationCode}
                  </div>
                </div>
              )}
              <div>
                <p className="text-neutral-500">Last updated</p>
                <p className="font-medium text-xs">
                  {new Date(asset.updatedAt).toLocaleString()}
                </p>
              </div>
            </div>
            {asset.description && (
              <div className="pt-3 border-t">
                <p className="text-xs text-neutral-500 mb-1">Description</p>
                <p className="text-sm text-neutral-700">{asset.description}</p>
              </div>
            )}
            {asset.attributesJson && Object.keys(asset.attributesJson).length > 0 && (
              <div className="pt-3 border-t">
                <p className="text-xs text-neutral-500 mb-2">Attributes</p>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(asset.attributesJson).map(([k, v]) => (
                    <Badge key={k} variant="outline" className="text-xs">
                      {k}: {String(v)}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Consignment & Risk */}
        <Card>
          <CardContent className="p-6 space-y-3">
            <h2 className="font-semibold flex items-center gap-2">
              <Shield className="w-4 h-4" /> Risk & Consignment
            </h2>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-neutral-500">Risk category</p>
                <p className="font-medium capitalize">{asset.riskCategory ?? "Not assessed"}</p>
              </div>
              <div>
                <p className="text-neutral-500">Consignment</p>
                <p className="font-medium">#{asset.consignmentAgreementId ?? "—"}</p>
              </div>
              <div>
                <p className="text-neutral-500">Created</p>
                <p className="font-medium text-xs">
                  {new Date(asset.createdAt).toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-neutral-500">Status</p>
                <Badge className={`${STATUS_COLORS[asset.status] ?? "bg-neutral-100"} border-0`}>
                  {asset.status.replace(/_/g, " ")}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Inspection History */}
      <Card>
        <CardContent className="p-6">
          <h2 className="font-semibold flex items-center gap-2 mb-4">
            <ClipboardCheck className="w-4 h-4" /> Inspection History
          </h2>
          {inspectionsQuery.isLoading ? (
            <p className="text-neutral-500 text-sm">Loading…</p>
          ) : inspectionsList.length === 0 ? (
            <p className="text-neutral-500 text-sm">No inspections recorded.</p>
          ) : (
            <div className="space-y-3">
              {inspectionsList.map((insp) => (
                <div
                  key={insp.id}
                  className="p-4 rounded-lg border bg-neutral-50 flex items-start gap-4"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="outline" className="capitalize text-xs">
                        {insp.type}
                      </Badge>
                      <Badge className={`border-0 text-xs ${GRADE_COLORS[insp.conditionGrade] ?? "bg-neutral-100"}`}>
                        Grade {insp.conditionGrade}
                      </Badge>
                      <span className="text-xs text-neutral-500">
                        Score: {insp.conditionScore}/100
                      </span>
                      {insp.authenticityVerified && (
                        <Badge className="bg-green-100 text-green-700 border-0 text-xs">
                          Authentic
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-neutral-600 mt-1">
                      Value: {formatSar(insp.marketValueHalalas)} · Daily: {formatSar(insp.recommendedDailyPriceHalalas)}
                    </p>
                    {insp.conditionNotes && (
                      <p className="text-xs text-neutral-500 mt-1">{insp.conditionNotes}</p>
                    )}
                  </div>
                  <div className="text-right text-xs text-neutral-500 shrink-0">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {new Date(insp.createdAt).toLocaleDateString()}
                    </div>
                    <p className="mt-1">Inspector #{insp.inspectorId}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Inventory Movements */}
      <Card>
        <CardContent className="p-6">
          <h2 className="font-semibold flex items-center gap-2 mb-4">
            <MapPin className="w-4 h-4" /> Inventory Movements
          </h2>
          {movementsQuery.isLoading ? (
            <p className="text-neutral-500 text-sm">Loading…</p>
          ) : movements.length === 0 ? (
            <p className="text-neutral-500 text-sm">No movements recorded.</p>
          ) : (
            <div className="space-y-2">
              {movements.map((m: any) => (
                <div
                  key={m.id}
                  className="p-3 rounded-lg border flex items-center gap-3 text-sm"
                >
                  <div className="flex-1">
                    <span className="font-mono text-xs">{m.fromLocation}</span>
                    <span className="mx-2 text-neutral-400">→</span>
                    <span className="font-mono text-xs">{m.toLocation}</span>
                  </div>
                  <Badge variant="outline" className="text-xs capitalize">
                    {m.reason?.replace(/_/g, " ") ?? "—"}
                  </Badge>
                  <span className="text-xs text-neutral-500">
                    {new Date(m.createdAt).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
