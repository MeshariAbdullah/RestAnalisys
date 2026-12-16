import React, { useState } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { rentalsApi, assetsApi, inspectionsApi, formatSar } from "@/lib/api";

type Grade = "A" | "B" | "C" | "D";
type Risk = "low" | "medium" | "high" | "ultra_high";
type Recommendation = "clean" | "minor_wear" | "damaged" | "lost";

export default function ReturnInspectionForm({
  rentalId,
}: {
  rentalId: number;
}) {
  const [, navigate] = useLocation();
  const [authenticityVerified, setAuthenticityVerified] = useState(true);
  const [conditionScore, setConditionScore] = useState(85);
  const [conditionGrade, setConditionGrade] = useState<Grade>("B");
  const [conditionNotes, setConditionNotes] = useState("");
  const [marketValueSar, setMarketValueSar] = useState("");
  const [recommendedDailySar, setRecommendedDailySar] = useState("");
  const [riskCategory, setRiskCategory] = useState<Risk>("medium");
  const [recommendation, setRecommendation] =
    useState<Recommendation>("clean");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const rentalQuery = useQuery({
    queryKey: ["rental", rentalId],
    queryFn: () => rentalsApi.get(rentalId),
  });

  const rental = rentalQuery.data?.rental;

  const assetQuery = useQuery({
    queryKey: ["asset", rental?.assetId],
    queryFn: () => assetsApi.get(rental!.assetId),
    enabled: !!rental?.assetId,
  });

  const asset = assetQuery.data;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!rental || !asset) return;
    setSubmitting(true);
    setError(null);
    try {
      const marketValueHalalas = Math.round(Number(marketValueSar) * 100);
      const recommendedDailyPriceHalalas = Math.round(
        Number(recommendedDailySar) * 100
      );
      if (!marketValueHalalas || !recommendedDailyPriceHalalas) {
        throw new Error("Market value and daily price are required");
      }
      await inspectionsApi.createReturn({
        assetId: asset.id,
        rentalId: rental.id,
        authenticityVerified,
        conditionScore,
        conditionGrade,
        conditionNotes: conditionNotes || undefined,
        marketValueHalalas,
        recommendedDailyPriceHalalas,
        riskCategory,
        checklist: { recommendation },
      });
      navigate("/inspector");
    } catch (err) {
      setError((err as Error).message ?? "Submission failed");
    } finally {
      setSubmitting(false);
    }
  }

  if (rentalQuery.isLoading || assetQuery.isLoading) {
    return (
      <div className="p-8 max-w-3xl mx-auto">
        <p className="text-neutral-500">Loading rental details…</p>
      </div>
    );
  }

  if (!rental) {
    return (
      <div className="p-8 max-w-3xl mx-auto">
        <p className="text-red-600">Rental not found.</p>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-3xl mx-auto">
      <div className="flex items-center gap-3 mb-2 text-sm text-neutral-500">
        <RotateCcw className="w-4 h-4" />
        Return inspection
      </div>
      <h1 className="text-3xl font-bold mb-1">
        {asset ? `${asset.brand} — ${asset.title}` : "Return inspection"}
      </h1>
      <p className="text-neutral-500 mb-6">
        Inspect the returned asset for Rental #{rental.reference}.
      </p>

      <Card className="mb-6">
        <CardContent className="p-5">
          <div className="flex items-center gap-3 flex-wrap text-sm">
            <Badge variant="outline">{rental.status.replace(/_/g, " ")}</Badge>
            <span className="text-neutral-500">
              {rental.startDate} → {rental.endDate}
            </span>
            <span className="text-neutral-500">
              ({rental.durationDays} days)
            </span>
            <span className="font-semibold">
              {formatSar(rental.totalPayableHalalas)}
            </span>
          </div>
        </CardContent>
      </Card>

      <form onSubmit={handleSubmit}>
        <Card>
          <CardContent className="p-6 space-y-6">
            <section>
              <h2 className="font-semibold mb-3">Authenticity check</h2>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="radio"
                    checked={authenticityVerified}
                    onChange={() => setAuthenticityVerified(true)}
                  />
                  Genuine — matches intake record
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="radio"
                    checked={!authenticityVerified}
                    onChange={() => setAuthenticityVerified(false)}
                  />
                  Suspicious / swapped
                </label>
              </div>
            </section>

            <section>
              <h2 className="font-semibold mb-3">Condition assessment</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>Condition score (0–100)</Label>
                  <Input
                    type="number"
                    min="0"
                    max="100"
                    value={conditionScore}
                    onChange={(e) => setConditionScore(Number(e.target.value))}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>Grade</Label>
                  <Select
                    value={conditionGrade}
                    onValueChange={(v) => setConditionGrade(v as Grade)}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="A">A — pristine</SelectItem>
                      <SelectItem value="B">B — minor wear</SelectItem>
                      <SelectItem value="C">C — visible wear</SelectItem>
                      <SelectItem value="D">D — damaged</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Textarea
                value={conditionNotes}
                onChange={(e) => setConditionNotes(e.target.value)}
                placeholder="New scratches, stains, missing parts, packaging condition…"
                rows={3}
                className="mt-3"
              />
            </section>

            <section>
              <h2 className="font-semibold mb-3">Recommendation</h2>
              <Select
                value={recommendation}
                onValueChange={(v) => setRecommendation(v as Recommendation)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="clean">
                    Clean — no damage, close rental normally
                  </SelectItem>
                  <SelectItem value="minor_wear">
                    Minor wear — within acceptable limits
                  </SelectItem>
                  <SelectItem value="damaged">
                    Damaged — penalty applies
                  </SelectItem>
                  <SelectItem value="lost">
                    Lost / not returned — full claim
                  </SelectItem>
                </SelectContent>
              </Select>
            </section>

            <section>
              <h2 className="font-semibold mb-3">
                Post-return valuation & pricing
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>Current market value (SAR)</Label>
                  <Input
                    type="number"
                    min="1"
                    value={marketValueSar}
                    onChange={(e) => setMarketValueSar(e.target.value)}
                    className="mt-1"
                    required
                  />
                </div>
                <div>
                  <Label>Recommended daily rental (SAR)</Label>
                  <Input
                    type="number"
                    min="1"
                    value={recommendedDailySar}
                    onChange={(e) => setRecommendedDailySar(e.target.value)}
                    className="mt-1"
                    required
                  />
                </div>
              </div>
            </section>

            <section>
              <h2 className="font-semibold mb-3">Risk assessment</h2>
              <Select
                value={riskCategory}
                onValueChange={(v) => setRiskCategory(v as Risk)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="ultra_high">Ultra high</SelectItem>
                </SelectContent>
              </Select>
            </section>
          </CardContent>
        </Card>

        {error && (
          <div className="mt-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded p-3">
            {error}
          </div>
        )}

        <div className="flex gap-3 mt-6">
          <Button
            type="submit"
            disabled={submitting}
            className="bg-amber-500 text-neutral-950 hover:bg-amber-400"
          >
            {submitting ? "Submitting…" : "Submit return inspection"}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate("/inspector")}
          >
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}
