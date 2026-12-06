import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { FileSearch, ChevronLeft, ChevronRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { adminApi } from "@/lib/api";
import Layout from "@/components/Layout";

const PAGE_SIZE = 30;

const entityColors: Record<string, string> = {
  user: "bg-blue-100 text-blue-700",
  asset: "bg-purple-100 text-purple-700",
  rental: "bg-amber-100 text-amber-700",
  dispute: "bg-red-100 text-red-700",
  payment: "bg-green-100 text-green-700",
  inspection: "bg-teal-100 text-teal-700",
};

export default function AuditLogs() {
  const [page, setPage] = useState(0);
  const [actionFilter, setActionFilter] = useState("");
  const [entityFilter, setEntityFilter] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["audit-logs", page, actionFilter, entityFilter],
    queryFn: () =>
      adminApi.auditLogs({
        limit: PAGE_SIZE,
        offset: page * PAGE_SIZE,
        action: actionFilter || undefined,
        entityType: entityFilter || undefined,
      }),
  });

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <Layout>
      <div className="p-8 max-w-6xl mx-auto">
        <div className="flex items-center gap-3 mb-2">
          <FileSearch className="w-7 h-7 text-amber-500" />
          <h1 className="text-3xl font-bold">Audit log</h1>
        </div>
        <p className="text-neutral-500 mb-6">
          Immutable record of every material action on the platform.
        </p>

        <div className="flex gap-3 mb-6">
          <Input
            placeholder="Filter by action (e.g. rental.create)"
            value={actionFilter}
            onChange={(e) => {
              setActionFilter(e.target.value);
              setPage(0);
            }}
            className="max-w-xs"
          />
          <Input
            placeholder="Filter by entity type"
            value={entityFilter}
            onChange={(e) => {
              setEntityFilter(e.target.value);
              setPage(0);
            }}
            className="max-w-xs"
          />
        </div>

        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-6 text-center text-neutral-500">Loading…</div>
            ) : items.length === 0 ? (
              <div className="p-6 text-center text-neutral-500">
                No audit log entries found.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-neutral-500 text-left">
                      <th className="p-3 font-medium w-40">Timestamp</th>
                      <th className="p-3 font-medium">Action</th>
                      <th className="p-3 font-medium">Entity</th>
                      <th className="p-3 font-medium">Actor</th>
                      <th className="p-3 font-medium">IP</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((entry) => (
                      <tr
                        key={entry.id}
                        className="border-b last:border-0 hover:bg-neutral-50"
                      >
                        <td className="p-3 text-neutral-500 text-xs font-mono whitespace-nowrap">
                          {new Date(entry.createdAt).toLocaleString()}
                        </td>
                        <td className="p-3 font-mono text-xs">
                          {entry.action}
                        </td>
                        <td className="p-3">
                          <Badge
                            className={
                              entityColors[entry.entityType] ??
                              "bg-neutral-100 text-neutral-700"
                            }
                          >
                            {entry.entityType}
                            {entry.entityId != null && ` #${entry.entityId}`}
                          </Badge>
                        </td>
                        <td className="p-3 text-xs">
                          {entry.actorRole && (
                            <span className="text-neutral-500">
                              {entry.actorRole}
                            </span>
                          )}
                          {entry.actorUserId && (
                            <span className="ml-1 text-neutral-400">
                              (#{entry.actorUserId})
                            </span>
                          )}
                        </td>
                        <td className="p-3 text-xs font-mono text-neutral-400">
                          {entry.ip ?? "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-4">
            <p className="text-sm text-neutral-500">
              {total} entries · page {page + 1} of {totalPages}
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page === 0}
                onClick={() => setPage((p) => p - 1)}
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages - 1}
                onClick={() => setPage((p) => p + 1)}
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
