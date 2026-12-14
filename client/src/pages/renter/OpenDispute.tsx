import React, { useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { AlertTriangle, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { rentalsApi, disputesApi, type Rental } from "@/lib/api";

const CATEGORIES = [
  { value: "damage", label: "Damage to item" },
  { value: "loss", label: "Item lost" },
  { value: "fraud", label: "Suspected fraud" },
  { value: "service", label: "Service issue" },
  { value: "billing", label: "Billing dispute" },
] as const;

export default function OpenDispute() {
  const [, setLocation] = useLocation();
  const [rentalId, setRentalId] = useState<number | null>(null);
  const [category, setCategory] = useState<string>("");
  const [summary, setSummary] = useState("");
  const [error, setError] = useState<string | null>(null);

  const { data: rentals, isLoading } = useQuery({
    queryKey: ["my-rentals-for-dispute"],
    queryFn: () => rentalsApi.mine(),
  });

  const mutation = useMutation({
    mutationFn: () => {
      if (!rentalId || !category || !summary.trim()) {
        throw new Error("Please fill all required fields");
      }
      return disputesApi.open({
        rentalId,
        category: category as "damage" | "loss" | "fraud" | "service" | "billing",
        summary,
      });
    },
    onSuccess: () => setLocation("/my-rentals"),
    onError: (err) => setError((err as Error).message),
  });

  const eligibleRentals = (rentals ?? []).filter((r: Rental) =>
    ["active", "out_for_delivery", "return_in_transit", "closed", "closed_with_penalty"].includes(r.status)
  );

  return (
    <div className="p-8 max-w-2xl mx-auto">
      <button
        onClick={() => history.back()}
        className="flex items-center gap-1 text-sm text-neutral-500 hover:text-neutral-700 mb-4"
      >
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      <div className="flex items-center gap-3 mb-2">
        <AlertTriangle className="w-7 h-7 text-red-500" />
        <h1 className="text-3xl font-bold">Open a dispute</h1>
      </div>
      <p className="text-neutral-500 mb-8">
        Report an issue with one of your rentals. Our team will investigate and
        resolve it.
      </p>

      <Card>
        <CardContent className="p-6 space-y-5">
          <div>
            <label className="text-sm font-medium text-neutral-700 block mb-1.5">
              Rental
            </label>
            {isLoading ? (
              <div className="h-10 bg-neutral-100 animate-pulse rounded" />
            ) : eligibleRentals.length === 0 ? (
              <p className="text-sm text-neutral-500">
                No eligible rentals found. Disputes can be opened for active or
                recently closed rentals.
              </p>
            ) : (
              <Select
                value={rentalId ? String(rentalId) : ""}
                onValueChange={(v) => setRentalId(Number(v))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a rental…" />
                </SelectTrigger>
                <SelectContent>
                  {eligibleRentals.map((r: Rental) => (
                    <SelectItem key={r.id} value={String(r.id)}>
                      {r.reference} — {r.startDate} to {r.endDate} ({r.status.replace(/_/g, " ")})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          <div>
            <label className="text-sm font-medium text-neutral-700 block mb-1.5">
              Category
            </label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger>
                <SelectValue placeholder="Select category…" />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((c) => (
                  <SelectItem key={c.value} value={c.value}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-sm font-medium text-neutral-700 block mb-1.5">
              Description
            </label>
            <Textarea
              placeholder="Describe the issue in detail (minimum 10 characters)…"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              rows={4}
            />
            <p className="text-xs text-neutral-400 mt-1">
              {summary.length}/10 characters minimum
            </p>
          </div>

          {error && (
            <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded p-3">
              {error}
            </div>
          )}

          <Button
            onClick={() => mutation.mutate()}
            disabled={
              mutation.isPending ||
              !rentalId ||
              !category ||
              summary.trim().length < 10
            }
            className="w-full bg-red-600 text-white hover:bg-red-500"
          >
            {mutation.isPending ? "Submitting…" : "Submit dispute"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
