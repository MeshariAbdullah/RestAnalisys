import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { FileText, Search, ChevronLeft, ChevronRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface AuditLog {
  id: number;
  actorUserId: number | null;
  actorRole: string | null;
  action: string;
  entityType: string;
  entityId: number | null;
  beforeJson: unknown;
  afterJson: unknown;
  ip: string | null;
  createdAt: string;
}

interface AuditResponse {
  items: AuditLog[];
  total: number;
  limit: number;
  offset: number;
}

const PAGE_SIZE = 25;

const ENTITY_TYPES = ["", "user", "asset", "rental", "payment", "sanad", "dispute", "shipment"];

function ActionBadge({ action }: { action: string }) {
  const colors: Record<string, string> = {
    create: "bg-green-100 text-green-700",
    approve: "bg-blue-100 text-blue-700",
    reject: "bg-red-100 text-red-700",
    block: "bg-red-100 text-red-700",
    unblock: "bg-green-100 text-green-700",
    cancel: "bg-amber-100 text-amber-800",
    close: "bg-neutral-100 text-neutral-700",
    sign: "bg-blue-100 text-blue-700",
    charge: "bg-green-100 text-green-700",
    refund: "bg-amber-100 text-amber-800",
  };

  const keyword = Object.keys(colors).find((k) => action.includes(k));
  const cls = keyword ? colors[keyword] : "bg-neutral-100 text-neutral-700";

  return (
    <Badge className={`${cls} border-0 font-mono text-xs`}>{action}</Badge>
  );
}

function fetchAuditLogs(params: {
  offset: number;
  entityType?: string;
  action?: string;
}): Promise<AuditResponse> {
  const qs = new URLSearchParams();
  qs.set("limit", String(PAGE_SIZE));
  qs.set("offset", String(params.offset));
  if (params.entityType) qs.set("entityType", params.entityType);
  if (params.action) qs.set("action", params.action);

  const base = import.meta.env.VITE_API_URL ?? "";
  return fetch(`${base}/api/admin/audit-logs?${qs}`, {
    headers: {
      Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
    },
  }).then(async (r) => {
    if (!r.ok) throw new Error("Failed to load audit logs");
    return r.json();
  });
}

export default function AuditLogs() {
  const [page, setPage] = useState(0);
  const [entityType, setEntityType] = useState("");
  const [actionFilter, setActionFilter] = useState("");
  const [searchAction, setSearchAction] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["audit-logs", page, entityType, searchAction],
    queryFn: () =>
      fetchAuditLogs({
        offset: page * PAGE_SIZE,
        entityType: entityType || undefined,
        action: searchAction || undefined,
      }),
  });

  const totalPages = data ? Math.ceil(data.total / PAGE_SIZE) : 0;

  function applySearch() {
    setSearchAction(actionFilter);
    setPage(0);
  }

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <h1 className="text-3xl font-bold mb-2">Audit logs</h1>
      <p className="text-neutral-500 mb-6">
        Immutable record of every material action on the platform.
      </p>

      {/* Filters */}
      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-3 items-end">
            <div className="min-w-[180px]">
              <label className="text-xs text-neutral-500 block mb-1">Entity type</label>
              <Select
                value={entityType}
                onValueChange={(v) => {
                  setEntityType(v);
                  setPage(0);
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All entities" />
                </SelectTrigger>
                <SelectContent>
                  {ENTITY_TYPES.map((t) => (
                    <SelectItem key={t || "all"} value={t}>
                      {t || "All entities"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex-1 min-w-[200px]">
              <label className="text-xs text-neutral-500 block mb-1">Action</label>
              <div className="flex gap-2">
                <Input
                  placeholder="e.g. user.block, rental.cancel"
                  value={actionFilter}
                  onChange={(e) => setActionFilter(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && applySearch()}
                />
                <Button variant="outline" onClick={applySearch}>
                  <Search className="w-4 h-4" />
                </Button>
              </div>
            </div>
            <div className="text-sm text-neutral-500">
              {data ? `${data.total} records` : ""}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-14 rounded-lg bg-neutral-100 animate-pulse" />
          ))}
        </div>
      ) : !data || data.items.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center text-neutral-500">
            <FileText className="w-10 h-10 mx-auto mb-3 text-neutral-300" />
            <p>No audit logs match your filters.</p>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border">
            <table className="w-full text-sm">
              <thead className="bg-neutral-50">
                <tr>
                  <th className="text-left p-3 font-medium text-neutral-500">Time</th>
                  <th className="text-left p-3 font-medium text-neutral-500">Action</th>
                  <th className="text-left p-3 font-medium text-neutral-500">Entity</th>
                  <th className="text-left p-3 font-medium text-neutral-500">Actor</th>
                  <th className="text-left p-3 font-medium text-neutral-500">IP</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data.items.map((log) => (
                  <tr key={log.id} className="hover:bg-neutral-50">
                    <td className="p-3 text-neutral-600 whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString("en-SA", {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                        second: "2-digit",
                      })}
                    </td>
                    <td className="p-3">
                      <ActionBadge action={log.action} />
                    </td>
                    <td className="p-3">
                      <span className="text-neutral-700">{log.entityType}</span>
                      {log.entityId && (
                        <span className="text-neutral-400 ml-1">#{log.entityId}</span>
                      )}
                    </td>
                    <td className="p-3">
                      {log.actorUserId ? (
                        <span className="text-neutral-700">
                          User #{log.actorUserId}
                          {log.actorRole && (
                            <span className="text-neutral-400 ml-1 text-xs">
                              ({log.actorRole})
                            </span>
                          )}
                        </span>
                      ) : (
                        <span className="text-neutral-400">System</span>
                      )}
                    </td>
                    <td className="p-3 text-neutral-400 font-mono text-xs">
                      {log.ip ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between mt-4">
            <p className="text-sm text-neutral-500">
              Page {page + 1} of {totalPages}
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page === 0}
                onClick={() => setPage((p) => p - 1)}
              >
                <ChevronLeft className="w-4 h-4" /> Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page + 1 >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
