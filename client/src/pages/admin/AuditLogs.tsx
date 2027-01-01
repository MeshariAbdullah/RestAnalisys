import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ScrollText, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { adminApi } from "@/lib/api";

const PAGE_SIZE = 30;

function actionColor(action: string): string {
  if (action.includes("create") || action.includes("submit") || action.includes("register"))
    return "bg-green-100 text-green-800";
  if (action.includes("approve") || action.includes("publish") || action.includes("verified"))
    return "bg-blue-100 text-blue-800";
  if (action.includes("reject") || action.includes("block") || action.includes("cancel"))
    return "bg-red-100 text-red-800";
  if (action.includes("close") || action.includes("discharge"))
    return "bg-amber-100 text-amber-800";
  return "bg-neutral-100 text-neutral-700";
}

export default function AuditLogs() {
  const [offset, setOffset] = useState(0);
  const [actionFilter, setActionFilter] = useState("");
  const [entityTypeFilter, setEntityTypeFilter] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["audit-logs", offset, actionFilter, entityTypeFilter],
    queryFn: () =>
      adminApi.auditLogs({
        limit: PAGE_SIZE,
        offset,
        ...(actionFilter ? { action: actionFilter } : {}),
        ...(entityTypeFilter ? { entityType: entityTypeFilter } : {}),
      }),
  });

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const hasNext = offset + PAGE_SIZE < total;
  const hasPrev = offset > 0;

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex items-center gap-3 mb-2">
        <ScrollText className="w-7 h-7 text-amber-500" />
        <h1 className="text-3xl font-bold">Audit logs</h1>
      </div>
      <p className="text-neutral-500 mb-6">
        Immutable record of every material action on the platform.
      </p>

      <div className="flex flex-wrap gap-3 mb-6">
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 w-4 h-4 text-neutral-400" />
          <Input
            className="pl-8 w-56"
            placeholder="Filter by action…"
            value={actionFilter}
            onChange={(e) => {
              setActionFilter(e.target.value);
              setOffset(0);
            }}
          />
        </div>
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 w-4 h-4 text-neutral-400" />
          <Input
            className="pl-8 w-56"
            placeholder="Filter by entity type…"
            value={entityTypeFilter}
            onChange={(e) => {
              setEntityTypeFilter(e.target.value);
              setOffset(0);
            }}
          />
        </div>
        <span className="text-sm text-neutral-500 self-center ml-auto">
          {total} total entries
        </span>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <p className="p-6 text-neutral-500 text-sm">Loading…</p>
          ) : items.length === 0 ? (
            <p className="p-6 text-neutral-500 text-sm">No audit log entries found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-neutral-50 text-left">
                    <th className="px-4 py-3 font-medium text-neutral-600">Timestamp</th>
                    <th className="px-4 py-3 font-medium text-neutral-600">Action</th>
                    <th className="px-4 py-3 font-medium text-neutral-600">Entity</th>
                    <th className="px-4 py-3 font-medium text-neutral-600">Actor</th>
                    <th className="px-4 py-3 font-medium text-neutral-600">IP</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {items.map((log) => (
                    <tr key={log.id} className="hover:bg-neutral-50/50 transition-colors">
                      <td className="px-4 py-3 text-neutral-500 whitespace-nowrap font-mono text-xs">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          variant="secondary"
                          className={actionColor(log.action)}
                        >
                          {log.action}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="text-neutral-600">{log.entityType}</span>
                        {log.entityId != null && (
                          <span className="text-neutral-400 ml-1">#{log.entityId}</span>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {log.actorFullName ? (
                          <span>{log.actorFullName}</span>
                        ) : log.actorUserId ? (
                          <span className="text-neutral-400">User #{log.actorUserId}</span>
                        ) : (
                          <span className="text-neutral-400">System</span>
                        )}
                        {log.actorRole && (
                          <span className="text-xs text-neutral-400 ml-1">
                            ({log.actorRole})
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-neutral-400 font-mono text-xs">
                        {log.ip ?? "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {total > PAGE_SIZE && (
        <div className="flex items-center justify-between mt-4">
          <p className="text-sm text-neutral-500">
            Showing {offset + 1}–{Math.min(offset + PAGE_SIZE, total)} of {total}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={!hasPrev}
              onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
            >
              <ChevronLeft className="w-4 h-4 mr-1" /> Prev
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!hasNext}
              onClick={() => setOffset(offset + PAGE_SIZE)}
            >
              Next <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
