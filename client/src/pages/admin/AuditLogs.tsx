import React, { useEffect, useState } from "react";
import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { auditApi, type AuditLogEntry } from "@/lib/api";
import { FileSearch, ChevronLeft, ChevronRight } from "lucide-react";

export default function AuditLogs() {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [entityType, setEntityType] = useState("");
  const [action, setAction] = useState("");
  const limit = 25;

  function load(off = 0) {
    auditApi
      .list({
        entityType: entityType || undefined,
        action: action || undefined,
        limit,
        offset: off,
      })
      .then((r) => {
        setLogs(r.items);
        setTotal(r.total);
        setOffset(off);
      })
      .catch(() => {});
  }

  useEffect(() => {
    load(0);
  }, []);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    load(0);
  }

  return (
    <Layout>
      <div className="p-6 space-y-6">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <FileSearch className="w-6 h-6" /> Audit Logs
        </h1>

        <form onSubmit={handleSearch} className="flex items-end gap-3">
          <div>
            <label className="text-xs text-neutral-500">Entity Type</label>
            <Input
              value={entityType}
              onChange={(e) => setEntityType(e.target.value)}
              placeholder="user, asset, rental..."
              className="w-48"
            />
          </div>
          <div>
            <label className="text-xs text-neutral-500">Action</label>
            <Input
              value={action}
              onChange={(e) => setAction(e.target.value)}
              placeholder="auth.login, rental.create..."
              className="w-48"
            />
          </div>
          <Button type="submit" variant="outline">Search</Button>
        </form>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm text-neutral-500">
              {total} total entries
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-neutral-500 border-b">
                    <th className="pb-2 pr-4">Time</th>
                    <th className="pb-2 pr-4">Action</th>
                    <th className="pb-2 pr-4">Entity</th>
                    <th className="pb-2 pr-4">Actor</th>
                    <th className="pb-2">IP</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr key={log.id} className="border-b border-neutral-50 hover:bg-neutral-50">
                      <td className="py-2 pr-4 text-xs text-neutral-400 whitespace-nowrap">
                        {new Date(log.createdAt).toLocaleString("en-SA")}
                      </td>
                      <td className="py-2 pr-4">
                        <Badge variant="outline" className="font-mono text-xs">{log.action}</Badge>
                      </td>
                      <td className="py-2 pr-4 text-xs">
                        {log.entityType}
                        {log.entityId != null && <span className="text-neutral-400"> #{log.entityId}</span>}
                      </td>
                      <td className="py-2 pr-4 text-xs">
                        {log.actorRole && <Badge variant="outline" className="capitalize mr-1">{log.actorRole}</Badge>}
                        {log.actorUserId && <span className="text-neutral-400">#{log.actorUserId}</span>}
                      </td>
                      <td className="py-2 text-xs text-neutral-400">{log.ip ?? "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between mt-4">
              <Button
                variant="outline"
                size="sm"
                disabled={offset === 0}
                onClick={() => load(Math.max(0, offset - limit))}
              >
                <ChevronLeft className="w-4 h-4" /> Previous
              </Button>
              <span className="text-xs text-neutral-400">
                {offset + 1}–{Math.min(offset + limit, total)} of {total}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={offset + limit >= total}
                onClick={() => load(offset + limit)}
              >
                Next <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
