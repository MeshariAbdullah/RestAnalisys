import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, X as XIcon, Diamond, Globe } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { assetsApi, adminApi, formatSar, type Asset } from "@/lib/api";

export default function AssetApprovals() {
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const pendingQuery = useQuery({
    queryKey: ["assets-pending"],
    queryFn: () => assetsApi.pending(),
  });

  async function act(id: number, approved: boolean) {
    setError(null);
    try {
      const reason = approved
        ? undefined
        : prompt("Rejection reason?") ?? undefined;
      if (!approved && !reason) return;
      await assetsApi.review(id, approved, reason);
      await qc.invalidateQueries({ queryKey: ["assets-pending"] });
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function publish(id: number) {
    setError(null);
    try {
      await assetsApi.publish(id);
      await qc.invalidateQueries({ queryKey: ["assets-pending"] });
    } catch (err) {
      setError((err as Error).message);
    }
  }

  const pending = pendingQuery.data ?? [];
  const readyToPublish = pending.filter((a: Asset) => a.status === "ready_for_listing");
  const awaitingReview = pending.filter((a: Asset) => a.status === "pending_approval");

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <h1 className="text-3xl font-bold mb-2">Asset approvals</h1>
      <p className="text-neutral-500 mb-8">
        Moderate newly submitted assets and publish ready listings.
      </p>

      {error && (
        <div className="mb-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded p-3">
          {error}
        </div>
      )}

      <Tabs defaultValue="review">
        <TabsList className="mb-4">
          <TabsTrigger value="review">
            Awaiting Review {awaitingReview.length > 0 && `(${awaitingReview.length})`}
          </TabsTrigger>
          <TabsTrigger value="publish">
            Ready to Publish {readyToPublish.length > 0 && `(${readyToPublish.length})`}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="review">
          {pendingQuery.isLoading ? (
            <p className="text-neutral-500">Loading…</p>
          ) : awaitingReview.length === 0 ? (
            <Card>
              <CardContent className="p-12 text-center text-neutral-500">
                No assets awaiting review.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {awaitingReview.map((asset: Asset) => (
                <AssetRow key={asset.id} asset={asset}>
                  <Button
                    className="bg-green-600 hover:bg-green-700"
                    onClick={() => act(asset.id, true)}
                  >
                    <CheckCircle2 className="w-4 h-4 mr-1" />
                    Approve
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => act(asset.id, false)}
                  >
                    <XIcon className="w-4 h-4 mr-1" />
                    Reject
                  </Button>
                </AssetRow>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="publish">
          {pendingQuery.isLoading ? (
            <p className="text-neutral-500">Loading…</p>
          ) : readyToPublish.length === 0 ? (
            <Card>
              <CardContent className="p-12 text-center text-neutral-500">
                No assets ready to publish.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {readyToPublish.map((asset: Asset) => (
                <AssetRow key={asset.id} asset={asset}>
                  <Button
                    className="bg-amber-500 text-neutral-950 hover:bg-amber-400"
                    onClick={() => publish(asset.id)}
                  >
                    <Globe className="w-4 h-4 mr-1" />
                    Publish listing
                  </Button>
                </AssetRow>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function AssetRow({ asset, children }: { asset: Asset; children: React.ReactNode }) {
  return (
    <Card>
      <CardContent className="p-5 flex items-center gap-4">
        <div className="w-20 h-20 bg-neutral-100 rounded-md flex items-center justify-center shrink-0 overflow-hidden">
          {asset.submissionImagesJson?.[0] ? (
            <img
              src={asset.submissionImagesJson[0]}
              alt=""
              className="w-full h-full object-cover"
            />
          ) : (
            <Diamond className="w-10 h-10 text-neutral-300" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs uppercase text-neutral-500">
            {asset.brand}
          </p>
          <p className="font-semibold">{asset.title}</p>
          <div className="flex items-center gap-2 mt-2">
            <Badge variant="outline">
              {asset.status.replace(/_/g, " ")}
            </Badge>
            <span className="text-xs text-neutral-500">
              Declared {formatSar(asset.ownerDeclaredValueHalalas)}
            </span>
            {asset.evaluatedValueHalalas != null && (
              <span className="text-xs text-neutral-500">
                Eval {formatSar(asset.evaluatedValueHalalas)}
              </span>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          {children}
        </div>
      </CardContent>
    </Card>
  );
}
