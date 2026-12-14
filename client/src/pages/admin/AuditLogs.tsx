import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { FileText, Search, Filter, ChevronLeft, ChevronRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { adminApi } from "@/lib/api";

const PAGE_SIZE = 50;

function actionColor(action: string): string {
  if (action.includes("block") || action.includes("reject") || action.includes("execute"))
    return "bg-red-100 text-red-700";
  if (action.includes("approve") || action.includes("sign") || action.includes("discharge"))
    return "bg-green-100 text-green-700";
  if (action.includes("create") || action.includes("submit"))
    return "bg-blue-100 text-blue-700";
  return "bg-neutral-100 text-neutral-700";
}

export default function AuditLogs() {
  const [entityType, setEntityType] = useState("");
  const [action, setAction] = useState("");
  const [offset, setOffset] = useState(0);

  const { data, isLoading } = useQuery({
    queryKey: ["audit-logs", entityType, action, offset],
    queryFn: () =>
      adminApi.auditLogs({
        entityType: entityType || undefined,
        action: action || undefined,
        limit: PAGE_SIZE,
        offset,
      }),
  });

  const { data: stats } = useQuery({
    queryKey: ["audit-stats"],
    queryFn: () => adminApi.auditLogStats(),
  });

  const logs = data?.items ?? [];

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex items-center gap-3 mb-2">
        <FileText className="w-7 h-7 text-neutral-700" />
        <h1 className="text-3xl font-bold">Audit logs</h1>
      </div>
      <p className="text-neutral-500 mb-6">
        Immutable record of every material action on the platform.
      </p>

      {stats && stats.length > 0 && (
        <div className="flex gap-2 flex-wrap mb-6">
          {stats.slice(0, 10).map((s: { action: string; count: number }) => (
            <Badge
              key={s.action}
              variant="outline"
              className="cursor-pointer hover:bg-neutral-100"
              onClick={() => {
                setAction(s.action);
                setOffset(0);
              }}
            >
              {s.action} ({s.count})
            </Badge>
          ))}
        </div>
      )}

      <div className="flex gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <Input
            placeholder="Filter by entity type (user, asset, rental…)"
            value={entityType}
            onChange={(e) => {
              setEntityType(e.target.value);
              setOffset(0);
            }}
            className="pl-9"
          />
        </div>
        <div className="relative flex-1">
          <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <Input
            placeholder="Filter by action (asset.approve, user.block…)"
            value={action}
            onChange={(e) => {
              setAction(e.target.value);
              setOffset(0);
            }}
            className="pl-9"
          />
        </div>
        {(entityType || action) && (
          <Button
            variant="ghost"
            onClick={() => {
              setEntityType("");
              setAction("");
              setOffset(0);
            }}
          >
            Clear
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-16 rounded-lg bg-neutral-100 animate-pulse" />
          ))}
        </div>
      ) : logs.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center text-neutral-500">
            <FileText className="w-12 h-12 mx-auto mb-3 text-neutral-300" />
            <p>No audit logs match your filters.</p>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="space-y-2">
            {logs.map((log: AuditLog) => (
              <Card key={log.id} className="hover:bg-neutral-50/50 transition-colors">
                <CardContent className="p-4 flex items-start gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge className={`border-0 ${actionColor(log.action)}`}>
                        {log.action}
                      </Badge>
                      <span className="text-xs text-neutral-400">
                        {log.entityType}
                        {log.entityId != null ? ` #${log.entityId}` : ""}
                      </span>
                    </div>
                    <p className="text-sm mt-1.5 text-neutral-700">
                      <span className="font-medium">
                        {log.actorName ?? log.actorEmail ?? "System"}
                      </span>
                      {log.actorRole && (
                        <span className="text-neutral-400 ml-1">
                          ({log.actorRole})
                        </span>
                      )}
                    </p>
                    {log.ip && (
                      <p className="text-xs text-neutral-400 mt-0.5">
                        IP: {log.ip}
                      </p>
                    )}
                  </div>
                  <time className="text-xs text-neutral-400 whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleString()}
                  </time>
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
              Showing {offset + 1}–{offset + logs.length}
              {data?.total != null ? ` of ${data.total}` : ""}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={logs.length < PAGE_SIZE}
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

interface AuditLog {
  id: number;
  actorUserId?: number;
  actorRole?: string;
  actorEmail?: string;
  actorName?: string;
  action: string;
  entityType: string;
  entityId?: number;
  ip?: string;
  createdAt: string;
}
