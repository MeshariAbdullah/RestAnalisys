import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ScrollText, Filter } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";

interface AuditEntry {
  id: number;
  actorUserId: number | null;
  actorRole: string | null;
  action: string;
  entityType: string;
  entityId: number | null;
  ip: string | null;
  createdAt: string;
}

const API_BASE = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL}/api`
  : "/api";

function getToken(): string | null {
  return localStorage.getItem("auth_token");
}

async function fetchAuditLogs(params: {
  entityType?: string;
  action?: string;
  limit?: number;
  offset?: number;
}): Promise<{ items: AuditEntry[]; total: number }> {
  const token = getToken();
  const qs = new URLSearchParams();
  if (params.entityType) qs.set("entityType", params.entityType);
  if (params.action) qs.set("action", params.action);
  if (params.limit) qs.set("limit", String(params.limit));
  if (params.offset) qs.set("offset", String(params.offset));
  const res = await fetch(`${API_BASE}/admin/audit-logs?${qs}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) return { items: [], total: 0 };
  return res.json();
}

const ENTITY_TYPES = ["", "user", "asset", "rental", "payment", "dispute", "shipment"];

function actionColor(action: string): string {
  if (action.includes("create") || action.includes("register")) return "bg-green-100 text-green-800";
  if (action.includes("close") || action.includes("cancel") || action.includes("block")) return "bg-red-100 text-red-800";
  if (action.includes("approve") || action.includes("sign") || action.includes("verify")) return "bg-blue-100 text-blue-800";
  return "bg-neutral-100 text-neutral-700";
}

export default function AuditLog() {
  const [entityType, setEntityType] = useState("");
  const [page, setPage] = useState(0);
  const pageSize = 25;

  const { data, isLoading } = useQuery({
    queryKey: ["audit-logs", entityType, page],
    queryFn: () =>
      fetchAuditLogs({
        entityType: entityType || undefined,
        limit: pageSize,
        offset: page * pageSize,
      }),
  });

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <ScrollText className="w-8 h-8 text-neutral-500" />
            Audit Log
          </h1>
          <p className="text-neutral-500 mt-1">Immutable record of all material actions.</p>
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-neutral-400" />
          <select
            value={entityType}
            onChange={(e) => { setEntityType(e.target.value); setPage(0); }}
            className="text-sm border border-neutral-200 rounded-lg px-3 py-2 bg-white"
          >
            <option value="">All entities</option>
            {ENTITY_TYPES.filter(Boolean).map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-neutral-100 text-left text-neutral-500">
                <th className="px-4 py-3 font-medium">Time</th>
                <th className="px-4 py-3 font-medium">Action</th>
                <th className="px-4 py-3 font-medium">Entity</th>
                <th className="px-4 py-3 font-medium">Actor</th>
                <th className="px-4 py-3 font-medium">IP</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={5} className="px-4 py-3">
                      <div className="h-5 bg-neutral-100 rounded animate-pulse" />
                    </td>
                  </tr>
                ))
              ) : !data || data.items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-neutral-400">
                    No audit entries found.
                  </td>
                </tr>
              ) : (
                data.items.map((entry) => (
                  <tr key={entry.id} className="border-b border-neutral-50 hover:bg-neutral-50">
                    <td className="px-4 py-3 text-xs text-neutral-500 whitespace-nowrap">
                      {formatDate(entry.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <Badge className={`${actionColor(entry.action)} border-0 text-xs font-mono`}>
                        {entry.action}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-neutral-700">
                      {entry.entityType}
                      {entry.entityId != null && (
                        <span className="text-neutral-400 ml-1">#{entry.entityId}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-neutral-500">
                      {entry.actorRole && (
                        <span className="text-xs bg-neutral-100 rounded px-1.5 py-0.5 mr-1">
                          {entry.actorRole}
                        </span>
                      )}
                      {entry.actorUserId ? `#${entry.actorUserId}` : "system"}
                    </td>
                    <td className="px-4 py-3 text-xs text-neutral-400 font-mono">
                      {entry.ip ?? "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {data && data.total > pageSize && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-neutral-100">
            <p className="text-xs text-neutral-500">
              Showing {page * pageSize + 1}–{Math.min((page + 1) * pageSize, data.total)} of {data.total}
            </p>
            <div className="flex gap-2">
              <button
                disabled={page === 0}
                onClick={() => setPage(page - 1)}
                className="text-sm px-3 py-1 rounded border border-neutral-200 disabled:opacity-30 hover:bg-neutral-50"
              >
                Previous
              </button>
              <button
                disabled={(page + 1) * pageSize >= data.total}
                onClick={() => setPage(page + 1)}
                className="text-sm px-3 py-1 rounded border border-neutral-200 disabled:opacity-30 hover:bg-neutral-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
