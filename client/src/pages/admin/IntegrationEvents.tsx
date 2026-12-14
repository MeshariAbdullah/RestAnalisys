import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Webhook, RefreshCw, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { adminApi } from "@/lib/api";

const PAGE_SIZE = 50;
const PROVIDERS = ["all", "nafath", "nafith", "hyperpay", "zatca", "courier"];

export default function IntegrationEvents() {
  const [provider, setProvider] = useState("all");
  const [processedFilter, setProcessedFilter] = useState<string>("all");
  const [offset, setOffset] = useState(0);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["integration-events", provider, processedFilter, offset],
    queryFn: () =>
      adminApi.integrationEvents({
        provider: provider === "all" ? undefined : provider,
        processed:
          processedFilter === "all"
            ? undefined
            : processedFilter === "processed",
        limit: PAGE_SIZE,
        offset,
      }),
  });

  const reprocess = useMutation({
    mutationFn: (id: number) => adminApi.reprocessEvent(id),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["integration-events"] }),
  });

  const events = data?.items ?? [];

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex items-center gap-3 mb-2">
        <Webhook className="w-7 h-7 text-neutral-700" />
        <h1 className="text-3xl font-bold">Integration events</h1>
      </div>
      <p className="text-neutral-500 mb-6">
        Webhooks and API calls from Nafath, Nafith, payment gateways, and couriers.
      </p>

      <div className="flex gap-2 flex-wrap mb-4">
        {PROVIDERS.map((p) => (
          <Button
            key={p}
            variant={provider === p ? "default" : "outline"}
            size="sm"
            onClick={() => {
              setProvider(p);
              setOffset(0);
            }}
            className={provider === p ? "bg-neutral-900 text-white" : ""}
          >
            {p === "all" ? "All providers" : p}
          </Button>
        ))}
      </div>

      <div className="flex gap-2 mb-6">
        {["all", "processed", "unprocessed"].map((f) => (
          <Button
            key={f}
            variant={processedFilter === f ? "default" : "ghost"}
            size="sm"
            onClick={() => {
              setProcessedFilter(f);
              setOffset(0);
            }}
          >
            {f === "all" ? "All" : f === "processed" ? "Processed" : "Unprocessed"}
          </Button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-20 rounded-lg bg-neutral-100 animate-pulse" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center text-neutral-500">
            <Webhook className="w-12 h-12 mx-auto mb-3 text-neutral-300" />
            <p>No integration events match your filters.</p>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="space-y-2">
            {events.map((evt: IntegrationEvent) => (
              <Card key={evt.id}>
                <CardContent className="p-4 flex items-start gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <Badge className="bg-indigo-100 text-indigo-700 border-0">
                        {evt.provider}
                      </Badge>
                      <span className="text-sm font-medium">{evt.eventType}</span>
                      {evt.processed ? (
                        <Badge className="bg-green-100 text-green-700 border-0">
                          processed
                        </Badge>
                      ) : (
                        <Badge className="bg-amber-100 text-amber-700 border-0">
                          pending
                        </Badge>
                      )}
                    </div>
                    {evt.referenceId && (
                      <p className="text-xs text-neutral-500 mt-1">
                        Ref: {evt.referenceId}
                      </p>
                    )}
                    {evt.error && (
                      <p className="text-xs text-red-600 mt-1 font-mono">
                        {evt.error}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <time className="text-xs text-neutral-400 whitespace-nowrap">
                      {new Date(evt.createdAt).toLocaleString()}
                    </time>
                    {!evt.processed && (
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={reprocess.isPending}
                        onClick={() => reprocess.mutate(evt.id)}
                      >
                        <RefreshCw className="w-3 h-3 mr-1" />
                        Retry
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="flex items-center justify-between mt-6">
            <Button
              variant="outline"
              size="sm"
              disabled={offset === 0}
              onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
            >
              <ChevronLeft className="w-4 h-4 mr-1" />
              Previous
            </Button>
            <span className="text-sm text-neutral-500">
              Showing {offset + 1}–{offset + events.length}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={events.length < PAGE_SIZE}
              onClick={() => setOffset(offset + PAGE_SIZE)}
            >
              Next
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

interface IntegrationEvent {
  id: number;
  provider: string;
  eventType: string;
  referenceId?: string;
  processed: boolean;
  error?: string;
  createdAt: string;
}
