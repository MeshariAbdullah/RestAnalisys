import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ScrollText, ChevronLeft, ChevronRight, ChevronDown, ChevronUp } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { adminApi, type AuditLog } from "@/lib/api";

const PAGE_SIZE = 25;

const ENTITY_TYPES = ["user", "asset", "rental", "payment", "dispute", "shipment", "inspection"];

function timeAgo(dateStr: string): string {
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString("en-SA");
}

function roleBadgeColor(role: string | null): string {
  switch (role) {
    case "super_admin":
      return "bg-red-100 text-red-700";
    case "admin":
      return "bg-amber-100 text-amber-700";
    case "operations":
      return "bg-blue-100 text-blue-700";
    case "inspector":
      return "bg-purple-100 text-purple-700";
    case "owner":
      return "bg-green-100 text-green-700";
    case "renter":
      return "bg-neutral-100 text-neutral-700";
    default:
      return "bg-neutral-100 text-neutral-500";
  }
}

function JsonDiff({ label, data }: { label: string; data: unknown }) {
  if (data == null) return null;
  return (
    <div>
      <p className="text-xs font-medium text-neutral-500 mb-1">{label}</p>
      <pre className="text-xs bg-neutral-100 rounded p-3 overflow-x-auto max-h-48 whitespace-pre-wrap break-all">
        {JSON.stringify(data, null, 2)}
      </pre>
    </div>
  );
}

function AuditRow({ log }: { log: AuditLog }) {
  const [expanded, setExpanded] = useState(false);
  const hasDetails = log.beforeJson != null || log.afterJson != null;

  return (
    <>
      <tr
        className={`border-b border-neutral-100 hover:bg-neutral-50 transition-colors ${hasDetails ? "cursor-pointer" : ""}`}
        onClick={() => hasDetails && setExpanded(!expanded)}
      >
        <td className="px-4 py-3 text-sm text-neutral-500 whitespace-nowrap" title={new Date(log.createdAt).toLocaleString()}>
          {timeAgo(log.createdAt)}
        </td>
        <td className="px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">{log.actorName ?? "System"}</span>
            {log.actorRole && (
              <Badge className={`${roleBadgeColor(log.actorRole)} border-0 text-[10px] px-1.5 py-0`}>
                {log.actorRole.replace(/_/g, " ")}
              </Badge>
            )}
          </div>
          {log.actorEmail && (
            <p className="text-xs text-neutral-400">{log.actorEmail}</p>
          )}
        </td>
        <td className="px-4 py-3">
          <code className="text-xs bg-neutral-100 px-2 py-0.5 rounded font-mono">
            {log.action}
          </code>
        </td>
        <td className="px-4 py-3 text-sm">
          <span className="text-neutral-700">{log.entityType}</span>
          {log.entityId != null && (
            <span className="text-neutral-400 ml-1">#{log.entityId}</span>
          )}
        </td>
        <td className="px-4 py-3 text-xs text-neutral-400 font-mono whitespace-nowrap">
          {log.ip ?? "—"}
        </td>
        <td className="px-4 py-3 w-8">
          {hasDetails && (
            expanded
              ? <ChevronUp className="w-4 h-4 text-neutral-400" />
              : <ChevronDown className="w-4 h-4 text-neutral-400" />
          )}
        </td>
      </tr>
      {expanded && hasDetails && (
        <tr className="border-b border-neutral-100">
          <td colSpan={6} className="px-4 py-4 bg-neutral-50/50">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-4xl">
              <JsonDiff label="Before" data={log.beforeJson} />
              <JsonDiff label="After" data={log.afterJson} />
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

export default function AuditLogs() {
  const [entityType, setEntityType] = useState("");
  const [action, setAction] = useState("");
  const [offset, setOffset] = useState(0);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-audit-logs", entityType, action, offset],
    queryFn: () =>
      adminApi.auditLogs({
        entityType: entityType || undefined,
        action: action || undefined,
        limit: PAGE_SIZE,
        offset,
      }),
  });

  const total = data?.total ?? 0;
  const page = Math.floor(offset / PAGE_SIZE) + 1;
  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="flex items-center gap-3 mb-2">
        <ScrollText className="w-7 h-7 text-amber-500" />
        <h1 className="text-3xl font-bold">Audit logs</h1>
      </div>
      <p className="text-neutral-500 mb-6">
        Immutable record of every material action on the platform.
      </p>

      <div className="flex flex-wrap gap-3 mb-6">
        <select
          value={entityType}
          onChange={(e) => { setEntityType(e.target.value); setOffset(0); }}
          className="h-10 rounded-md border border-neutral-200 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
        >
          <option value="">All entity types</option>
          {ENTITY_TYPES.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>

        <input
          type="text"
          placeholder="Filter by action (e.g. rental.create)"
          value={action}
          onChange={(e) => { setAction(e.target.value); setOffset(0); }}
          className="h-10 rounded-md border border-neutral-200 bg-white px-3 text-sm w-64 focus:outline-none focus:ring-2 focus:ring-amber-500"
        />

        {(entityType || action) && (
          <Button
            variant="outline"
            size="sm"
            className="h-10"
            onClick={() => { setEntityType(""); setAction(""); setOffset(0); }}
          >
            Clear filters
          </Button>
        )}

        <span className="ml-auto text-sm text-neutral-500 self-center">
          {total.toLocaleString()} total entries
        </span>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-12 rounded bg-neutral-100 animate-pulse" />
              ))}
            </div>
          ) : !data || data.items.length === 0 ? (
            <div className="p-12 text-center text-neutral-500">
              <ScrollText className="w-12 h-12 mx-auto mb-3 text-neutral-300" />
              <p>No audit logs found.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-neutral-200 text-left">
                    <th className="px-4 py-3 text-xs font-medium text-neutral-500 uppercase">Time</th>
                    <th className="px-4 py-3 text-xs font-medium text-neutral-500 uppercase">Actor</th>
                    <th className="px-4 py-3 text-xs font-medium text-neutral-500 uppercase">Action</th>
                    <th className="px-4 py-3 text-xs font-medium text-neutral-500 uppercase">Entity</th>
                    <th className="px-4 py-3 text-xs font-medium text-neutral-500 uppercase">IP</th>
                    <th className="px-4 py-3 w-8"></th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((log) => (
                    <AuditRow key={log.id} log={log} />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-4">
          <Button
            variant="outline"
            size="sm"
            disabled={offset === 0}
            onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
          >
            <ChevronLeft className="w-4 h-4 mr-1" /> Previous
          </Button>
          <span className="text-sm text-neutral-500">
            Page {page} of {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={offset + PAGE_SIZE >= total}
            onClick={() => setOffset(offset + PAGE_SIZE)}
          >
            Next <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        </div>
      )}
    </div>
  );
}
