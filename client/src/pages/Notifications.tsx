import React, { useEffect, useState } from "react";
import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Bell, Check, CheckCheck } from "lucide-react";
import { notificationsApi, type AppNotification } from "@/lib/api";

const TYPE_COLORS: Record<string, string> = {
  "asset.approved": "bg-green-100 text-green-800",
  "asset.rejected": "bg-red-100 text-red-800",
  "asset.listed": "bg-blue-100 text-blue-800",
  "asset.inspection_complete": "bg-purple-100 text-purple-800",
  "rental.created": "bg-amber-100 text-amber-800",
  "rental.confirmed": "bg-green-100 text-green-800",
  "rental.closed": "bg-neutral-100 text-neutral-800",
  "rental.cancelled": "bg-red-100 text-red-800",
  "payout.ready": "bg-emerald-100 text-emerald-800",
  "dispute.opened": "bg-orange-100 text-orange-800",
  "dispute.resolved": "bg-teal-100 text-teal-800",
};

function typeLabel(type: string): string {
  const parts = type.split(".");
  return parts.map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(" · ");
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export default function NotificationsPage() {
  const [items, setItems] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    notificationsApi
      .list(100)
      .then(setItems)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  async function handleMarkRead(id: number) {
    await notificationsApi.markRead(id);
    setItems((prev) =>
      prev.map((n) => (n.id === id ? { ...n, readAt: new Date().toISOString() } : n))
    );
  }

  async function handleMarkAllRead() {
    await notificationsApi.markAllRead();
    setItems((prev) => prev.map((n) => ({ ...n, readAt: n.readAt ?? new Date().toISOString() })));
  }

  const unread = items.filter((n) => !n.readAt).length;

  return (
    <Layout>
      <div className="p-6 max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Bell className="w-6 h-6 text-amber-500" />
            <h1 className="text-2xl font-bold">Notifications</h1>
            {unread > 0 && (
              <Badge variant="destructive">{unread} unread</Badge>
            )}
          </div>
          {unread > 0 && (
            <Button variant="outline" size="sm" onClick={handleMarkAllRead}>
              <CheckCheck className="w-4 h-4 mr-2" />
              Mark all read
            </Button>
          )}
        </div>

        {loading && <p className="text-neutral-500">Loading…</p>}

        {!loading && items.length === 0 && (
          <Card>
            <CardContent className="py-12 text-center text-neutral-400">
              <Bell className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>No notifications yet.</p>
            </CardContent>
          </Card>
        )}

        <div className="space-y-2">
          {items.map((n) => (
            <Card
              key={n.id}
              className={n.readAt ? "opacity-70" : "border-l-4 border-l-amber-500"}
            >
              <CardContent className="py-4 flex items-start gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge
                      variant="outline"
                      className={TYPE_COLORS[n.type] ?? "bg-neutral-100 text-neutral-700"}
                    >
                      {typeLabel(n.type)}
                    </Badge>
                    <span className="text-xs text-neutral-400">{timeAgo(n.createdAt)}</span>
                  </div>
                  <p className="font-medium text-sm">{n.title}</p>
                  <p className="text-sm text-neutral-500 mt-0.5">{n.body}</p>
                </div>
                {!n.readAt && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleMarkRead(n.id)}
                    title="Mark as read"
                  >
                    <Check className="w-4 h-4" />
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </Layout>
  );
}
