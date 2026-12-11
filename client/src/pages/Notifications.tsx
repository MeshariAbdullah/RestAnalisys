import React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { notificationsApi, type Notification } from "@/lib/api";
// Layout is provided by ProtectedRoute
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Bell,
  FileText,
  CheckCircle,
  CheckCircle2,
  XCircle,
  ShoppingBag,
  BellOff,
} from "lucide-react";

const TYPE_ICON: Record<string, React.ComponentType<{ className?: string }>> = {
  rental_created: FileText,
  asset_approved: CheckCircle,
  asset_rejected: XCircle,
  rental_closed: CheckCircle2,
  asset_listed: ShoppingBag,
};

const TYPE_LABEL: Record<string, string> = {
  rental_created: "Rental",
  asset_approved: "Approved",
  asset_rejected: "Rejected",
  rental_closed: "Closed",
  asset_listed: "Listed",
};

function relativeTime(iso: string): string {
  const now = Date.now();
  const then = new Date(iso).getTime();
  const diffSec = Math.max(0, Math.floor((now - then) / 1000));
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay === 1) return "Yesterday";
  if (diffDay < 30) return `${diffDay}d ago`;
  return new Date(iso).toLocaleDateString("en-SA");
}

export default function NotificationsPage() {
  const qc = useQueryClient();

  const { data: notifications = [], isLoading } = useQuery({
    queryKey: ["notifications"],
    queryFn: () => notificationsApi.list(),
  });

  const markRead = useMutation({
    mutationFn: (id: number) => notificationsApi.markRead(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notifications"] });
      qc.invalidateQueries({ queryKey: ["notification-count"] });
    },
  });

  const markAllRead = useMutation({
    mutationFn: () => notificationsApi.markAllRead(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notifications"] });
      qc.invalidateQueries({ queryKey: ["notification-count"] });
    },
  });

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Notifications</h1>
            {unreadCount > 0 && (
              <p className="text-sm text-neutral-500 mt-1">
                {unreadCount} unread
              </p>
            )}
          </div>
          {unreadCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => markAllRead.mutate()}
              disabled={markAllRead.isPending}
            >
              Mark all as read
            </Button>
          )}
        </div>

        {isLoading && (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-20 rounded-lg bg-neutral-100 animate-pulse"
              />
            ))}
          </div>
        )}

        {!isLoading && notifications.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-neutral-400">
            <BellOff className="w-12 h-12 mb-3" />
            <p className="text-lg font-medium">No notifications yet</p>
            <p className="text-sm">
              You'll be notified about asset and rental updates here.
            </p>
          </div>
        )}

        {!isLoading && notifications.length > 0 && (
          <div className="space-y-2">
            {notifications.map((n) => (
              <NotificationCard
                key={n.id}
                notification={n}
                onMarkRead={() => markRead.mutate(n.id)}
                marking={markRead.isPending}
              />
            ))}
          </div>
        )}
      </div>
  );
}

function NotificationCard({
  notification: n,
  onMarkRead,
  marking,
}: {
  notification: Notification;
  onMarkRead: () => void;
  marking: boolean;
}) {
  const Icon = TYPE_ICON[n.type] ?? Bell;
  const label = TYPE_LABEL[n.type] ?? n.type.replace(/_/g, " ");

  return (
    <Card
      className={
        n.read
          ? "border-neutral-200 bg-white"
          : "border-l-4 border-l-amber-500 bg-amber-50/40"
      }
    >
      <CardContent className="flex items-start gap-3 p-4">
        <div
          className={`mt-0.5 shrink-0 rounded-full p-2 ${
            n.read
              ? "bg-neutral-100 text-neutral-400"
              : "bg-amber-100 text-amber-600"
          }`}
        >
          <Icon className="w-4 h-4" />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <span
              className={`text-sm font-medium ${
                n.read ? "text-neutral-600" : "text-neutral-900"
              }`}
            >
              {n.title}
            </span>
            <Badge
              variant="outline"
              className="text-[10px] px-1.5 py-0 capitalize"
            >
              {label}
            </Badge>
          </div>
          <p
            className={`text-sm ${
              n.read ? "text-neutral-400" : "text-neutral-600"
            }`}
          >
            {n.message}
          </p>
          <p className="text-xs text-neutral-400 mt-1">
            {relativeTime(n.createdAt)}
          </p>
        </div>

        {!n.read && (
          <Button
            variant="ghost"
            size="sm"
            className="shrink-0 text-xs text-neutral-500 hover:text-neutral-900"
            onClick={onMarkRead}
            disabled={marking}
          >
            Mark read
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
