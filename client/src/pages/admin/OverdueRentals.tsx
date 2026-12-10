import React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Clock, AlertTriangle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { adminApi } from "@/lib/api";

function severityColor(days: number) {
  if (days >= 7) return "bg-red-100 text-red-800";
  if (days >= 3) return "bg-orange-100 text-orange-800";
  return "bg-amber-100 text-amber-800";
}

export default function OverdueRentals() {
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["overdue-rentals"],
    queryFn: () => adminApi.overdueRentals(),
  });

  const flagMutation = useMutation({
    mutationFn: () => adminApi.flagOverdueRentals(),
    onSuccess: (result) => {
      qc.invalidateQueries({ queryKey: ["overdue-rentals"] });
      alert(`Created ${result.flagged} alert(s) for overdue rentals.`);
    },
  });

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex items-center gap-3 mb-2">
        <Clock className="w-7 h-7 text-red-500" />
        <h1 className="text-3xl font-bold">Overdue Rentals</h1>
      </div>
      <p className="text-neutral-500 mb-6">
        Active rentals past their end date that have not been returned.
      </p>

      <div className="mb-6">
        <Button
          onClick={() => flagMutation.mutate()}
          disabled={flagMutation.isPending || !data?.length}
          variant="destructive"
        >
          <AlertTriangle className="w-4 h-4 mr-2" />
          Flag all as alerts
        </Button>
      </div>

      {isLoading ? (
        <p className="text-neutral-400">Loading…</p>
      ) : data?.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-neutral-400">
            No overdue rentals. All good!
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {data?.map((r) => (
            <Card key={r.id}>
              <CardContent className="p-4 flex flex-wrap items-center gap-3">
                <span className="font-mono font-medium text-sm">
                  {r.reference}
                </span>
                <Badge className={severityColor(r.daysOverdue)}>
                  {r.daysOverdue} day{r.daysOverdue !== 1 ? "s" : ""} overdue
                </Badge>
                <span className="text-xs text-neutral-400">
                  Due: {r.endDate}
                </span>
                <span className="text-xs text-neutral-400">
                  Renter #{r.renterId}
                </span>
                <span className="text-xs text-neutral-400">
                  Asset #{r.assetId}
                </span>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
