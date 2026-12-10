import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Shield, ChevronLeft, ChevronRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { adminApi } from "@/lib/api";

const ENTITY_TYPES = [
  "all",
  "rental",
  "asset",
  "user",
  "payment",
  "shipment",
  "operational_alert",
  "system",
];

export default function AuditLogs() {
  const [page, setPage] = useState(1);
  const [entityType, setEntityType] = useState("all");
  const [actionFilter, setActionFilter] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["audit-logs", page, entityType, actionFilter],
    queryFn: () =>
      adminApi.auditLogs({
        page,
        limit: 30,
        entityType: entityType === "all" ? undefined : entityType,
        action: actionFilter || undefined,
      }),
  });

  const totalPages = data ? Math.ceil(data.total / data.limit) : 1;

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex items-center gap-3 mb-2">
        <Shield className="w-7 h-7 text-amber-500" />
        <h1 className="text-3xl font-bold">Audit Logs</h1>
      </div>
      <p className="text-neutral-500 mb-6">
        Immutable record of every material action on the platform.
      </p>

      <div className="flex flex-wrap gap-3 mb-6">
        <select
          className="border rounded-md px-3 py-2 text-sm bg-white"
          value={entityType}
          onChange={(e) => { setEntityType(e.target.value); setPage(1); }}
        >
          {ENTITY_TYPES.map((t) => (
            <option key={t} value={t}>
              {t === "all" ? "All entities" : t}
            </option>
          ))}
        </select>
        <Input
          className="max-w-xs"
          placeholder="Filter by action…"
          value={actionFilter}
          onChange={(e) => { setActionFilter(e.target.value); setPage(1); }}
        />
        <span className="text-sm text-neutral-400 self-center">
          {data ? `${data.total} records` : ""}
        </span>
      </div>

      {isLoading ? (
        <p className="text-neutral-400">Loading…</p>
      ) : (
        <>
          <div className="space-y-2">
            {data?.items.map((log) => (
              <Card key={log.id}>
                <CardContent className="p-4 flex flex-wrap items-center gap-3">
                  <Badge variant="outline" className="text-xs font-mono">
                    {log.action}
                  </Badge>
                  <Badge variant="secondary" className="text-xs">
                    {log.entityType}
                    {log.entityId != null ? ` #${log.entityId}` : ""}
                  </Badge>
                  {log.actorRole && (
                    <span className="text-xs text-neutral-400">
                      by {log.actorRole}
                      {log.actorUserId ? ` (uid ${log.actorUserId})` : ""}
                    </span>
                  )}
                  <span className="ml-auto text-xs text-neutral-400">
                    {new Date(log.createdAt).toLocaleString()}
                  </span>
                </CardContent>
              </Card>
            ))}
            {data?.items.length === 0 && (
              <p className="text-neutral-400 text-center py-8">
                No audit logs match the current filter.
              </p>
            )}
          </div>

          <div className="flex items-center justify-center gap-4 mt-6">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <span className="text-sm text-neutral-500">
              Page {page} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage(page + 1)}
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
