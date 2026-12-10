import React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Bell, Check, CheckCheck } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { notificationsApi } from "@/lib/api";

function typeColor(type: string) {
  if (type.includes("close") || type.includes("complete")) return "bg-green-100 text-green-800";
  if (type.includes("delivered")) return "bg-blue-100 text-blue-800";
  if (type.includes("enforcement") || type.includes("penalty")) return "bg-red-100 text-red-800";
  return "bg-neutral-100 text-neutral-700";
}

export default function NotificationsPage() {
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["notifications"],
    queryFn: () => notificationsApi.list(100),
  });

  const markReadMutation = useMutation({
    mutationFn: (id: number) => notificationsApi.markRead(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notifications"] });
      qc.invalidateQueries({ queryKey: ["notification-count"] });
    },
  });

  const markAllMutation = useMutation({
    mutationFn: () => notificationsApi.markAllRead(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notifications"] });
      qc.invalidateQueries({ queryKey: ["notification-count"] });
    },
  });

  const unreadCount = data?.filter((n) => !n.isRead).length ?? 0;

  return (
    <div className="p-8 max-w-3xl mx-auto">
      <div className="flex items-center gap-3 mb-2">
        <Bell className="w-7 h-7 text-amber-500" />
        <h1 className="text-3xl font-bold">Notifications</h1>
        {unreadCount > 0 && (
          <Badge className="bg-amber-500 text-white">{unreadCount} new</Badge>
        )}
      </div>
      <p className="text-neutral-500 mb-6">
        Your recent activity and updates.
      </p>

      {unreadCount > 0 && (
        <div className="mb-4">
          <Button
            variant="outline"
            size="sm"
            onClick={() => markAllMutation.mutate()}
            disabled={markAllMutation.isPending}
          >
            <CheckCheck className="w-4 h-4 mr-2" />
            Mark all as read
          </Button>
        </div>
      )}

      {isLoading ? (
        <p className="text-neutral-400">Loading…</p>
      ) : data?.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-neutral-400">
            No notifications yet.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {data?.map((n) => (
            <Card
              key={n.id}
              className={n.isRead ? "opacity-60" : "border-l-4 border-l-amber-500"}
            >
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-sm">{n.title}</span>
                      <Badge variant="outline" className={`text-xs ${typeColor(n.type)}`}>
                        {n.type.replace(/_/g, " ")}
                      </Badge>
                    </div>
                    <p className="text-sm text-neutral-600">{n.body}</p>
                    <p className="text-xs text-neutral-400 mt-1">
                      {new Date(n.createdAt).toLocaleString()}
                    </p>
                  </div>
                  {!n.isRead && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => markReadMutation.mutate(n.id)}
                      disabled={markReadMutation.isPending}
                      title="Mark as read"
                    >
                      <Check className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
