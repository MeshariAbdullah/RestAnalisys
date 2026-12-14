import React, { useState } from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, Filter } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { operationsApi } from "@/lib/api";

const SEVERITY_COLORS: Record<string, string> = {
  critical: "bg-red-600 text-white",
  high: "bg-red-100 text-red-700",
  medium: "bg-amber-100 text-amber-800",
  low: "bg-neutral-200 text-neutral-700",
};

const SEVERITY_ORDER = ["critical", "high", "medium", "low"];

type Alert = {
  id: number;
  type: string;
  severity: string;
  status: string;
  message: string;
  createdAt: string;
  resolvedAt?: string | null;
  resolvedByUserId?: number | null;
};

export default function AlertsPage() {
  const qc = useQueryClient();
  const [severityFilter, setSeverityFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("open");

  const { data, isLoading } = useQuery({
    queryKey: ["alerts"],
    queryFn: () => operationsApi.alerts(),
  });

  const resolveMutation = useMutation({
    mutationFn: (id: number) => operationsApi.resolveAlert(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["alerts"] }),
  });

  const alerts: Alert[] = data ?? [];

  const filtered = alerts
    .filter((a) => statusFilter === "all" ? true : a.status === statusFilter)
    .filter((a) => severityFilter === "all" ? true : a.severity === severityFilter)
    .sort((a, b) => {
      const si = SEVERITY_ORDER.indexOf(a.severity);
      const sj = SEVERITY_ORDER.indexOf(b.severity);
      if (si !== sj) return si - sj;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  const openCount = alerts.filter((a) => a.status === "open").length;
  const resolvedCount = alerts.filter((a) => a.status === "resolved").length;

  const severityCounts: Record<string, number> = {};
  for (const a of alerts.filter((a) => statusFilter === "all" || a.status === statusFilter)) {
    severityCounts[a.severity] = (severityCounts[a.severity] ?? 0) + 1;
  }

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold mb-2">Operational alerts</h1>
      <p className="text-neutral-500 mb-6">
        Risk events detected by the platform that need human attention.
      </p>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <Card className={openCount > 0 ? "border-red-200 bg-red-50/50" : ""}>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold">{openCount}</p>
            <p className="text-xs text-neutral-500">Open</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold">{resolvedCount}</p>
            <p className="text-xs text-neutral-500">Resolved</p>
          </CardContent>
        </Card>
        <Card className={severityCounts["critical"] ? "border-red-300 bg-red-50" : ""}>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-red-600">{severityCounts["critical"] ?? 0}</p>
            <p className="text-xs text-neutral-500">Critical</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-amber-600">{severityCounts["high"] ?? 0}</p>
            <p className="text-xs text-neutral-500">High</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2 mb-6">
        <Filter className="w-4 h-4 text-neutral-400" />
        <button
          onClick={() => setStatusFilter("open")}
          className={`text-xs px-3 py-1.5 rounded-full border transition-all ${
            statusFilter === "open"
              ? "bg-neutral-900 text-white border-neutral-900"
              : "bg-white border-neutral-200 hover:border-neutral-400"
          }`}
        >
          Open ({openCount})
        </button>
        <button
          onClick={() => setStatusFilter("resolved")}
          className={`text-xs px-3 py-1.5 rounded-full border transition-all ${
            statusFilter === "resolved"
              ? "bg-neutral-900 text-white border-neutral-900"
              : "bg-white border-neutral-200 hover:border-neutral-400"
          }`}
        >
          Resolved ({resolvedCount})
        </button>
        <button
          onClick={() => setStatusFilter("all")}
          className={`text-xs px-3 py-1.5 rounded-full border transition-all ${
            statusFilter === "all"
              ? "bg-neutral-900 text-white border-neutral-900"
              : "bg-white border-neutral-200 hover:border-neutral-400"
          }`}
        >
          All ({alerts.length})
        </button>

        <span className="w-px h-4 bg-neutral-200 mx-1" />

        {SEVERITY_ORDER.filter((s) => severityCounts[s]).map((s) => (
          <button
            key={s}
            onClick={() => setSeverityFilter(severityFilter === s ? "all" : s)}
            className={`text-xs px-3 py-1.5 rounded-full border transition-all ${
              severityFilter === s
                ? "bg-neutral-900 text-white border-neutral-900"
                : `${SEVERITY_COLORS[s] ?? "bg-neutral-100"} border-transparent hover:opacity-80`
            }`}
          >
            {s} ({severityCounts[s]})
          </button>
        ))}
      </div>

      {isLoading ? (
        <p className="text-neutral-500">Loading…</p>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center text-neutral-500">
            <CheckCircle2 className="w-12 h-12 mx-auto mb-3 text-green-300" />
            {statusFilter === "open"
              ? "No open alerts. Everything looks clean."
              : "No alerts match your filters."}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((a) => (
            <Card
              key={a.id}
              className={`${a.status === "open" ? "" : "opacity-60"} ${
                a.severity === "critical" && a.status === "open"
                  ? "border-red-300 bg-red-50/30"
                  : ""
              }`}
            >
              <CardContent className="p-5 flex items-start gap-4">
                <div
                  className={`shrink-0 w-10 h-10 rounded-lg flex items-center justify-center ${
                    a.severity === "critical"
                      ? "bg-red-100"
                      : a.severity === "high"
                        ? "bg-red-50"
                        : "bg-amber-100"
                  }`}
                >
                  <AlertTriangle
                    className={`w-5 h-5 ${
                      a.severity === "critical"
                        ? "text-red-600"
                        : "text-amber-600"
                    }`}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-semibold">
                      {a.type.replace(/_/g, " ")}
                    </p>
                    <Badge className={`border-0 ${SEVERITY_COLORS[a.severity] ?? "bg-neutral-100"}`}>
                      {a.severity}
                    </Badge>
                    <Badge variant="outline">{a.status}</Badge>
                  </div>
                  <p className="text-sm text-neutral-600 mt-1">{a.message}</p>
                  <p className="text-xs text-neutral-400 mt-2">
                    {new Date(a.createdAt).toLocaleString()}
                    {a.resolvedAt && (
                      <span className="ml-2">
                        · Resolved {new Date(a.resolvedAt).toLocaleString()}
                      </span>
                    )}
                  </p>
                </div>
                {a.status === "open" && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => resolveMutation.mutate(a.id)}
                    disabled={resolveMutation.isPending}
                  >
                    Resolve
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
