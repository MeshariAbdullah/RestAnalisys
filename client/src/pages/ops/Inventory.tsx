import React, { useState } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import {
  PackageSearch,
  Search,
  Diamond,
  Watch,
  Shirt,
  Gem,
  Sparkles,
  Box,
  MapPin,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { operationsApi, formatSar } from "@/lib/api";

const STATUS_COLORS: Record<string, string> = {
  pending_approval: "bg-amber-100 text-amber-700",
  in_inspection: "bg-orange-100 text-orange-700",
  inspection_reported: "bg-purple-100 text-purple-700",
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

type InventoryItem = {
  id: number;
  title: string;
  brand: string;
  category?: string;
  status: string;
  warehouseLocationCode: string | null;
  evaluatedValueHalalas: string | null;
  updatedAt: string;
};

export default function Inventory() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const { data, isLoading } = useQuery({
    queryKey: ["inventory"],
    queryFn: () => operationsApi.inventory(),
  });

  const items: InventoryItem[] = data ?? [];

  const filtered = items
    .filter((item) =>
      statusFilter === "all" ? true : item.status === statusFilter
    )
    .filter((item) =>
      categoryFilter === "all" ? true : item.category === categoryFilter
    )
    .filter((item) =>
      searchTerm
        ? item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          item.brand.toLowerCase().includes(searchTerm.toLowerCase()) ||
          String(item.id).includes(searchTerm)
        : true
    );

  const statusCounts: Record<string, number> = {};
  const categoryCounts: Record<string, number> = {};
  for (const item of items) {
    statusCounts[item.status] = (statusCounts[item.status] ?? 0) + 1;
    if (item.category) {
      categoryCounts[item.category] = (categoryCounts[item.category] ?? 0) + 1;
    }
  }

  const activeStatuses = Object.keys(statusCounts).sort();
  const activeCategories = Object.keys(categoryCounts).sort();

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <h1 className="text-3xl font-bold mb-2">Inventory</h1>
      <p className="text-neutral-500 mb-6">
        {items.length} assets tracked by the MLR warehouse.
      </p>

      {/* Status filter chips */}
      <div className="flex flex-wrap gap-2 mb-4">
        <button
          onClick={() => setStatusFilter("all")}
          className={`text-xs px-3 py-1.5 rounded-full border transition-all ${
            statusFilter === "all"
              ? "bg-neutral-900 text-white border-neutral-900"
              : "bg-white border-neutral-200 hover:border-neutral-400"
          }`}
        >
          All statuses ({items.length})
        </button>
        {activeStatuses.map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(statusFilter === s ? "all" : s)}
            className={`text-xs px-3 py-1.5 rounded-full border transition-all ${
              statusFilter === s
                ? "bg-neutral-900 text-white border-neutral-900"
                : `${STATUS_COLORS[s] ?? "bg-neutral-100"} border-transparent hover:opacity-80`
            }`}
          >
            {s.replace(/_/g, " ")} ({statusCounts[s]})
          </button>
        ))}
      </div>

      {/* Category filter chips */}
      {activeCategories.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-6">
          <button
            onClick={() => setCategoryFilter("all")}
            className={`text-xs px-3 py-1.5 rounded-full border transition-all ${
              categoryFilter === "all"
                ? "bg-neutral-900 text-white border-neutral-900"
                : "bg-white border-neutral-200 hover:border-neutral-400"
            }`}
          >
            All categories
          </button>
          {activeCategories.map((c) => {
            const Icon = CATEGORY_ICONS[c] ?? Box;
            return (
              <button
                key={c}
                onClick={() => setCategoryFilter(categoryFilter === c ? "all" : c)}
                className={`text-xs px-3 py-1.5 rounded-full border transition-all flex items-center gap-1 ${
                  categoryFilter === c
                    ? "bg-neutral-900 text-white border-neutral-900"
                    : "bg-white border-neutral-200 hover:border-neutral-400"
                }`}
              >
                <Icon className="w-3 h-3" />
                {c} ({categoryCounts[c]})
              </button>
            );
          })}
        </div>
      )}

      <div className="relative max-w-sm mb-6">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
        <Input
          placeholder="Search by title, brand or ID…"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-9"
        />
      </div>

      {isLoading ? (
        <p className="text-neutral-500">Loading…</p>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center text-neutral-500">
            <PackageSearch className="w-12 h-12 mx-auto mb-3 text-neutral-300" />
            No inventory items match your filters.
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead className="border-b bg-neutral-50 text-left">
                <tr>
                  <th className="p-4 font-medium">ID</th>
                  <th className="p-4 font-medium">Item</th>
                  <th className="p-4 font-medium">Category</th>
                  <th className="p-4 font-medium">Status</th>
                  <th className="p-4 font-medium">Location</th>
                  <th className="p-4 font-medium text-right">Value</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => {
                  const CatIcon = CATEGORY_ICONS[item.category ?? "other"] ?? Box;
                  return (
                    <tr key={item.id} className="border-b last:border-0 hover:bg-neutral-50">
                      <td className="p-4 font-mono text-xs">
                        <Link href={`/admin/assets/${item.id}`}>
                          <a className="text-amber-600 hover:underline">#{item.id}</a>
                        </Link>
                      </td>
                      <td className="p-4">
                        <p className="font-medium">{item.brand}</p>
                        <p className="text-xs text-neutral-500 mt-0.5">{item.title}</p>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-1.5 text-xs text-neutral-600">
                          <CatIcon className="w-3.5 h-3.5" />
                          {item.category ?? "—"}
                        </div>
                      </td>
                      <td className="p-4">
                        <Badge className={`border-0 ${STATUS_COLORS[item.status] ?? "bg-neutral-100"}`}>
                          {item.status.replace(/_/g, " ")}
                        </Badge>
                      </td>
                      <td className="p-4">
                        {item.warehouseLocationCode ? (
                          <div className="flex items-center gap-1 text-xs text-neutral-600">
                            <MapPin className="w-3 h-3" />
                            {item.warehouseLocationCode}
                          </div>
                        ) : (
                          <span className="text-xs text-neutral-400">—</span>
                        )}
                      </td>
                      <td className="p-4 text-right font-mono text-xs">
                        {item.evaluatedValueHalalas
                          ? formatSar(item.evaluatedValueHalalas)
                          : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
