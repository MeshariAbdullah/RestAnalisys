import React from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Server,
  Users,
  Diamond,
  FileText,
  RefreshCw,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { adminApi, healthApi } from "@/lib/api";

function IntegrationCard({
  name,
  configured,
  mode,
}: {
  name: string;
  configured: boolean;
  mode: string;
}) {
  return (
    <div className="flex items-center justify-between p-4 rounded-lg border bg-white">
      <div className="flex items-center gap-3">
        {configured ? (
          <CheckCircle className="w-5 h-5 text-green-500" />
        ) : (
          <AlertTriangle className="w-5 h-5 text-amber-500" />
        )}
        <div>
          <p className="font-medium capitalize">{name}</p>
          <p className="text-xs text-neutral-500">{mode}</p>
        </div>
      </div>
      <Badge
        className={`border-0 ${
          configured
            ? "bg-green-100 text-green-700"
            : "bg-amber-100 text-amber-700"
        }`}
      >
        {configured ? "Live" : "Dev Stub"}
      </Badge>
    </div>
  );
}

function CountTable({
  title,
  icon: Icon,
  data,
  labelKey,
}: {
  title: string;
  icon: typeof Users;
  data: Array<Record<string, unknown>>;
  labelKey: string;
}) {
  if (!data || data.length === 0) return null;
  const total = data.reduce((sum, r) => sum + Number(r.count ?? 0), 0);

  return (
    <Card>
      <CardContent className="p-6">
        <h3 className="font-semibold flex items-center gap-2 mb-4">
          <Icon className="w-4 h-4" /> {title}
          <span className="text-sm font-normal text-neutral-500 ml-auto">
            Total: {total}
          </span>
        </h3>
        <div className="space-y-2">
          {data.map((row, i) => {
            const label = String(row[labelKey] ?? "unknown");
            const count = Number(row.count ?? 0);
            const pct = total > 0 ? (count / total) * 100 : 0;
            return (
              <div key={i} className="flex items-center gap-3">
                <span className="text-sm w-40 truncate text-neutral-700">
                  {label.replace(/_/g, " ")}
                </span>
                <div className="flex-1 h-5 bg-neutral-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-400 rounded-full transition-all"
                    style={{ width: `${Math.max(pct, 2)}%` }}
                  />
                </div>
                <span className="text-sm font-mono w-12 text-right">{count}</span>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

export default function SystemStatus() {
  const statusQuery = useQuery({
    queryKey: ["system-status"],
    queryFn: () => adminApi.systemStatus(),
    refetchInterval: 30_000,
  });

  const healthQuery = useQuery({
    queryKey: ["health"],
    queryFn: () => healthApi.check(),
    refetchInterval: 30_000,
  });

  const status = statusQuery.data;
  const health = healthQuery.data;

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">System Status</h1>
          <p className="text-neutral-500 mt-1">
            Platform health, integrations and resource counts.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            statusQuery.refetch();
            healthQuery.refetch();
          }}
          disabled={statusQuery.isFetching}
        >
          <RefreshCw className={`w-4 h-4 mr-1 ${statusQuery.isFetching ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {/* Health Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <Card className={health?.ok ? "border-green-200 bg-green-50/50" : "border-red-200 bg-red-50/50"}>
          <CardContent className="p-5">
            <div className="flex items-center gap-2 mb-2">
              {health?.ok ? (
                <CheckCircle className="w-5 h-5 text-green-600" />
              ) : (
                <XCircle className="w-5 h-5 text-red-600" />
              )}
              <span className="text-sm font-medium">API Health</span>
            </div>
            <p className={`text-2xl font-bold ${health?.ok ? "text-green-700" : "text-red-700"}`}>
              {healthQuery.isLoading ? "…" : health?.ok ? "Healthy" : "Down"}
            </p>
            {health?.version && (
              <p className="text-xs text-neutral-500 mt-1">v{health.version}</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-2 text-sm text-neutral-500 mb-2">
              <Activity className="w-4 h-4" />
              Audit Actions (24h)
            </div>
            <p className="text-2xl font-bold">
              {statusQuery.isLoading ? "…" : status?.health.auditLogsLast24h ?? 0}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-2 text-sm text-neutral-500 mb-2">
              <AlertTriangle className="w-4 h-4" />
              Integration Errors
            </div>
            <p className={`text-2xl font-bold ${(status?.health.integrationErrorCount ?? 0) > 0 ? "text-red-600" : ""}`}>
              {statusQuery.isLoading ? "…" : status?.health.integrationErrorCount ?? 0}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-2 text-sm text-neutral-500 mb-2">
              <Server className="w-4 h-4" />
              Pending Events
            </div>
            <p className="text-2xl font-bold">
              {statusQuery.isLoading ? "…" : status?.health.unprocessedEventCount ?? 0}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Integrations */}
      <h2 className="text-lg font-semibold mb-3">Integrations</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-8">
        {status?.integrations &&
          Object.entries(status.integrations).map(([name, info]) => (
            <IntegrationCard key={name} name={name} configured={info.configured} mode={info.mode} />
          ))}
        {statusQuery.isLoading && (
          <>
            <div className="h-16 rounded-lg bg-neutral-100 animate-pulse" />
            <div className="h-16 rounded-lg bg-neutral-100 animate-pulse" />
          </>
        )}
      </div>

      {/* Distribution Charts */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <CountTable
          title="Users by Role"
          icon={Users}
          data={status?.counts.usersByRole ?? []}
          labelKey="role"
        />
        <CountTable
          title="Assets by Status"
          icon={Diamond}
          data={status?.counts.assetsByStatus ?? []}
          labelKey="status"
        />
        <CountTable
          title="Rentals by Status"
          icon={FileText}
          data={status?.counts.rentalsByStatus ?? []}
          labelKey="status"
        />
      </div>

      {status?.timestamp && (
        <p className="text-xs text-neutral-400 mt-6 text-center">
          Last updated: {new Date(status.timestamp).toLocaleString()}
        </p>
      )}
    </div>
  );
}
