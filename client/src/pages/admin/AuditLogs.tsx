import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { adminApi } from "@/lib/api";

const ENTITY_TYPES = ["user", "asset", "rental", "payment", "dispute", "shipment"];
const PAGE_SIZE = 50;

function formatTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString("en-SA", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function actionColor(action: string): string {
  if (action.includes("block")) return "bg-red-100 text-red-800";
  if (action.includes("reject")) return "bg-orange-100 text-orange-800";
  if (action.includes("approve") || action.includes("publish")) return "bg-green-100 text-green-800";
  if (action.includes("create") || action.includes("submit")) return "bg-blue-100 text-blue-800";
  if (action.includes("cancel") || action.includes("withdraw")) return "bg-yellow-100 text-yellow-800";
  return "bg-neutral-100 text-neutral-700";
}

export default function AuditLogs() {
  const [entityType, setEntityType] = useState<string>("");
  const [actionFilter, setActionFilter] = useState("");
  const [offset, setOffset] = useState(0);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-audit-logs", entityType, actionFilter, offset],
    queryFn: () =>
      adminApi.auditLogs({
        entityType: entityType || undefined,
        action: actionFilter || undefined,
        limit: PAGE_SIZE,
        offset,
      }),
  });

  const total = data?.total ?? 0;
  const logs = data?.logs ?? [];
  const totalPages = Math.ceil(total / PAGE_SIZE);
  const currentPage = Math.floor(offset / PAGE_SIZE) + 1;

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/admin">
          <a className="text-neutral-400 hover:text-neutral-600">
            <ArrowLeft className="w-5 h-5" />
          </a>
        </Link>
        <div>
          <h1 className="text-3xl font-bold">Audit logs</h1>
          <p className="text-neutral-500">Immutable record of platform actions</p>
        </div>
      </div>

      <Card className="mb-6">
        <CardContent className="p-4 flex flex-col sm:flex-row gap-3">
          <Select
            value={entityType}
            onValueChange={(v) => { setEntityType(v === "all" ? "" : v); setOffset(0); }}
          >
            <SelectTrigger className="w-full sm:w-[180px]">
              <SelectValue placeholder="All entities" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All entities</SelectItem>
              {ENTITY_TYPES.map((t) => (
                <SelectItem key={t} value={t}>{t}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            placeholder="Filter by action…"
            value={actionFilter}
            onChange={(e) => { setActionFilter(e.target.value); setOffset(0); }}
            className="sm:w-[240px]"
          />
          <div className="text-sm text-neutral-500 self-center ml-auto">
            {total} entries
          </div>
        </CardContent>
      </Card>

      <div className="overflow-x-auto">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="border-b text-left text-neutral-500">
              <th className="py-3 px-3 font-medium">Time</th>
              <th className="py-3 px-3 font-medium">Actor</th>
              <th className="py-3 px-3 font-medium">Action</th>
              <th className="py-3 px-3 font-medium">Entity</th>
              <th className="py-3 px-3 font-medium">Details</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={5} className="py-12 text-center text-neutral-400">Loading…</td>
              </tr>
            ) : logs.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-12 text-center text-neutral-400">No audit log entries found</td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id} className="border-b hover:bg-neutral-50">
                  <td className="py-3 px-3 whitespace-nowrap text-neutral-600">
                    {formatTime(log.createdAt)}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    <span className="text-neutral-800">
                      {log.actorRole ?? "system"}
                    </span>
                    {log.actorUserId && (
                      <span className="text-neutral-400 ml-1">#{log.actorUserId}</span>
                    )}
                  </td>
                  <td className="py-3 px-3">
                    <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${actionColor(log.action)}`}>
                      {log.action}
                    </span>
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    <Badge variant="outline">{log.entityType}</Badge>
                    {log.entityId != null && (
                      <span className="text-neutral-400 ml-1">#{log.entityId}</span>
                    )}
                  </td>
                  <td className="py-3 px-3 max-w-xs truncate text-neutral-500">
                    {log.afterJson
                      ? typeof log.afterJson === "string"
                        ? log.afterJson
                        : JSON.stringify(log.afterJson).slice(0, 120)
                      : "—"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-4">
          <p className="text-sm text-neutral-500">
            Page {currentPage} of {totalPages}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={offset === 0}
              onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
            >
              <ChevronLeft className="w-4 h-4 mr-1" /> Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={offset + PAGE_SIZE >= total}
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
