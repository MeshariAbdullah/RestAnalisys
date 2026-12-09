import React, { useState, useMemo, useCallback } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import {
  Search,
  Diamond,
  Watch,
  Shirt,
  Gem,
  SlidersHorizontal,
  ArrowUpDown,
  X,
  PackageOpen,
  Loader2,
  Sparkles,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { assetsApi, formatSar, type Asset } from "@/lib/api";

type SortOption = "newest" | "price_asc" | "price_desc" | "popular";

const CATEGORIES = [
  { id: undefined as string | undefined, label: "All", icon: Sparkles },
  { id: "handbag", label: "Handbags", icon: Diamond },
  { id: "watch", label: "Watches", icon: Watch },
  { id: "dress", label: "Dresses", icon: Shirt },
  { id: "jewelry", label: "Jewelry", icon: Gem },
  { id: "accessory", label: "Accessories", icon: Diamond },
] as const;

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "newest", label: "Newest First" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "popular", label: "Most Popular" },
];

const PRICE_RANGES = [
  { label: "Any Price", min: undefined, max: undefined },
  { label: "Under 100 SAR/day", min: undefined, max: 100 },
  { label: "100 - 500 SAR/day", min: 100, max: 500 },
  { label: "500 - 1,000 SAR/day", min: 500, max: 1000 },
  { label: "1,000+ SAR/day", min: 1000, max: undefined },
] as const;

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = React.useState(value);
  React.useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

export default function Browse() {
  const [category, setCategory] = useState<string | undefined>(undefined);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortOption>("newest");
  const [priceRange, setPriceRange] = useState(0);
  const [showFilters, setShowFilters] = useState(false);

  const debouncedSearch = useDebounce(search, 300);

  const selectedPrice = PRICE_RANGES[priceRange];
  const hasActiveFilters = category || debouncedSearch || priceRange > 0;

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["listings", category, debouncedSearch, sort, priceRange],
    queryFn: () =>
      assetsApi.listings({
        category,
        search: debouncedSearch || undefined,
        sort,
        minPrice: selectedPrice.min,
        maxPrice: selectedPrice.max,
        limit: 50,
      }),
  });

  const items = data?.items ?? [];

  const clearFilters = useCallback(() => {
    setCategory(undefined);
    setSearch("");
    setPriceRange(0);
    setSort("newest");
  }, []);

  return (
    <div className="min-h-screen bg-neutral-50">
      <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-7xl mx-auto">
        {/* Header */}
        <header className="mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900">
            The Collection
          </h1>
          <p className="text-neutral-500 mt-1 text-sm sm:text-base">
            Authenticated luxury — inspected, insured and ready to ship.
          </p>
        </header>

        {/* Search + Sort bar */}
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
            <Input
              placeholder="Search brand, model, title..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 bg-white"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <div className="flex gap-2">
            <Select value={sort} onValueChange={(v) => setSort(v as SortOption)}>
              <SelectTrigger className="w-[180px] bg-white">
                <ArrowUpDown className="w-4 h-4 mr-2 text-neutral-400" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SORT_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              variant={showFilters ? "default" : "outline"}
              onClick={() => setShowFilters(!showFilters)}
              className="sm:hidden"
              size="icon"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Category pills */}
        <div className="flex gap-2 flex-wrap mb-4">
          {CATEGORIES.map((c) => (
            <Button
              key={c.label}
              variant={category === c.id ? "default" : "outline"}
              onClick={() => setCategory(c.id)}
              className={
                category === c.id
                  ? "bg-neutral-900 text-white hover:bg-neutral-800"
                  : "bg-white"
              }
              size="sm"
            >
              <c.icon className="w-3.5 h-3.5 mr-1.5" />
              {c.label}
            </Button>
          ))}
        </div>

        {/* Price filter + active filters */}
        <div className="flex flex-wrap items-center gap-3 mb-6">
          <div className="flex items-center gap-2">
            <Label className="text-sm text-neutral-500 whitespace-nowrap">Price:</Label>
            <Select
              value={String(priceRange)}
              onValueChange={(v) => setPriceRange(Number(v))}
            >
              <SelectTrigger className="w-[180px] h-8 text-sm bg-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PRICE_RANGES.map((range, idx) => (
                  <SelectItem key={idx} value={String(idx)}>
                    {range.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              className="text-neutral-500 hover:text-neutral-700 h-8"
            >
              <X className="w-3.5 h-3.5 mr-1" />
              Clear filters
            </Button>
          )}

          {/* Results count */}
          <div className="ml-auto text-sm text-neutral-400">
            {isFetching ? (
              <Loader2 className="w-4 h-4 animate-spin inline mr-1" />
            ) : null}
            {items.length} {items.length === 1 ? "item" : "items"}
          </div>
        </div>

        {/* Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="rounded-xl overflow-hidden">
                <div className="aspect-[4/5] bg-neutral-200 animate-pulse" />
                <div className="p-4 space-y-3">
                  <div className="h-3 w-16 bg-neutral-200 animate-pulse rounded" />
                  <div className="h-4 w-3/4 bg-neutral-200 animate-pulse rounded" />
                  <div className="h-3 w-1/2 bg-neutral-200 animate-pulse rounded" />
                  <div className="flex justify-between mt-3">
                    <div className="h-5 w-24 bg-neutral-200 animate-pulse rounded" />
                    <div className="h-4 w-20 bg-neutral-200 animate-pulse rounded" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-24">
            <PackageOpen className="w-16 h-16 text-neutral-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-neutral-700 mb-1">
              No items found
            </h3>
            <p className="text-neutral-500 text-sm max-w-md mx-auto mb-6">
              {hasActiveFilters
                ? "Try adjusting your search or filters to find what you're looking for."
                : "New luxury items are added regularly. Check back soon."}
            </p>
            {hasActiveFilters && (
              <Button variant="outline" onClick={clearFilters}>
                Clear all filters
              </Button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {items.map((asset) => (
              <Link key={asset.id} href={`/browse/${asset.id}`}>
                <a className="group block">
                  <Card className="overflow-hidden border-neutral-200 bg-white hover:shadow-lg hover:border-neutral-300 transition-all duration-200 h-full">
                    {/* Image */}
                    <div className="aspect-[4/5] bg-neutral-100 relative overflow-hidden">
                      {(asset.studioImagesJson as string[])?.[0] ||
                      (asset.submissionImagesJson as string[])?.[0] ? (
                        <img
                          src={
                            (asset.studioImagesJson as string[])[0] ||
                            (asset.submissionImagesJson as string[])[0]
                          }
                          alt={asset.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center gap-2">
                          <Diamond className="w-12 h-12 text-neutral-300" />
                          <span className="text-xs text-neutral-400 uppercase tracking-wider">
                            {asset.brand}
                          </span>
                        </div>
                      )}
                      <Badge
                        variant="secondary"
                        className="absolute top-3 left-3 bg-white/90 text-neutral-700 backdrop-blur-sm text-xs capitalize"
                      >
                        {asset.category}
                      </Badge>
                      {asset.riskCategory === "low" && (
                        <Badge className="absolute top-3 right-3 bg-emerald-500/90 text-white backdrop-blur-sm text-xs">
                          Verified
                        </Badge>
                      )}
                    </div>

                    {/* Info */}
                    <CardContent className="p-4">
                      <p className="text-[11px] uppercase tracking-widest text-neutral-400 font-medium">
                        {asset.brand}
                      </p>
                      <h3 className="font-semibold text-neutral-900 mt-0.5 line-clamp-1 group-hover:text-neutral-600 transition-colors">
                        {asset.title}
                      </h3>
                      {asset.model && (
                        <p className="text-sm text-neutral-500 line-clamp-1 mt-0.5">
                          {asset.model}
                        </p>
                      )}
                      <div className="flex items-baseline justify-between mt-3 pt-3 border-t border-neutral-100">
                        <p className="text-amber-600 font-bold text-base">
                          {formatSar(asset.dailyRentalPriceHalalas)}
                          <span className="text-[11px] font-normal text-neutral-400 ml-0.5">
                            /day
                          </span>
                        </p>
                        <p className="text-[11px] text-neutral-400">
                          Value {formatSar(asset.evaluatedValueHalalas)}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </a>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
