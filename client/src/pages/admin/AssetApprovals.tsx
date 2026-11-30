import React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, X as XIcon, Diamond } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { assetsApi, formatSar, type Asset } from "@/lib/api";
import { getStatusLabel, getStatusColor } from "@/lib/utils";
import { useToast } from "@/components/ui/toast";

export default function AssetApprovals() {
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data, isLoading } = useQuery({
    queryKey: ["assets-pending"],
    queryFn: () => assetsApi.pending(),
  });

  async function act(id: number, approved: boolean) {
    try {
      const reason = approved
        ? undefined
        : prompt("Rejection reason?") ?? undefined;
      if (!approved && !reason) return;
      await assetsApi.review(id, approved, reason);
      await qc.invalidateQueries({ queryKey: ["assets-pending"] });
      toast({
        type: approved ? "success" : "info",
        title: approved ? "Asset approved" : "Asset rejected",
      });
    } catch (err) {
      toast({ type: "error", title: "Action failed", description: (err as Error).message });
    }
  }

  async function publish(id: number) {
    try {
      await assetsApi.publish(id);
      await qc.invalidateQueries({ queryKey: ["assets-pending"] });
      toast({ type: "success", title: "Asset published to catalog" });
    } catch (err) {
      toast({ type: "error", title: "Publish failed", description: (err as Error).message });
    }
  }

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <h1 className="text-3xl font-bold mb-2">Asset Approvals</h1>
      <p className="text-neutral-500 mb-8">
        Moderate newly submitted assets and publish ready listings.
      </p>

      {isLoading ? (
        <p className="text-neutral-500">Loading…</p>
      ) : !data || data.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center text-neutral-500">
            No assets awaiting approval.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {data.map((asset: Asset) => (
            <Card key={asset.id}>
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
                    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${getStatusColor(asset.status)}`}>
                      {getStatusLabel(asset.status)}
                    </span>
                    <span className="text-xs text-neutral-500">
                      Declared {formatSar(asset.ownerDeclaredValueHalalas)}
                    </span>
                    {asset.evaluatedValueHalalas && (
                      <span className="text-xs text-neutral-500">
                        Eval {formatSar(asset.evaluatedValueHalalas)}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex gap-2">
                  {asset.status === "pending_approval" && (
                    <>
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
                    </>
                  )}
                  {(asset.status === "ready_for_listing" || asset.status === "inspection_reported") && (
                    <Button
                      className="bg-amber-500 text-neutral-950 hover:bg-amber-400"
                      onClick={() => publish(asset.id)}
                    >
                      Publish listing
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
