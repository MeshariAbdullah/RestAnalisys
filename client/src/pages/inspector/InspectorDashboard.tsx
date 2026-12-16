import React from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { ClipboardCheck, Diamond, RotateCcw } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  inspectionsApi,
  rentalsApi,
  formatSar,
  type Asset,
  type Rental,
} from "@/lib/api";

export default function InspectorDashboard() {
  const intakeQuery = useQuery({
    queryKey: ["inspection-queue"],
    queryFn: () => inspectionsApi.queue(),
  });

  const rentalsQuery = useQuery({
    queryKey: ["all-rentals"],
    queryFn: () => rentalsApi.list(),
  });

  const returnRentals = (rentalsQuery.data ?? []).filter(
    (r: Rental) => r.status === "under_inspection"
  );

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="flex items-center gap-3 mb-2 text-sm text-neutral-500">
        <ClipboardCheck className="w-4 h-4" />
        Inspector queue
      </div>
      <h1 className="text-3xl font-bold mb-1">Inspection queue</h1>
      <p className="text-neutral-500 mb-8">
        Assets awaiting authentication, valuation or return inspection.
      </p>

      <h2 className="text-xl font-bold mb-4">Intake inspections</h2>
      {intakeQuery.isLoading ? (
        <p className="text-neutral-500">Loading…</p>
      ) : !intakeQuery.data || intakeQuery.data.length === 0 ? (
        <Card className="mb-8">
          <CardContent className="p-12 text-center text-neutral-500">
            No assets awaiting intake inspection.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3 mb-8">
          {intakeQuery.data.map((asset: Asset) => (
            <Card key={asset.id}>
              <CardContent className="p-5 flex items-center gap-4">
                <div className="w-16 h-16 bg-neutral-100 rounded-md flex items-center justify-center shrink-0 overflow-hidden">
                  {asset.submissionImagesJson?.[0] ? (
                    <img
                      src={asset.submissionImagesJson[0]}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Diamond className="w-8 h-8 text-neutral-300" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs uppercase tracking-wider text-neutral-500">
                    {asset.brand}
                  </p>
                  <p className="font-semibold truncate">{asset.title}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <Badge variant="outline">
                      {asset.status.replace(/_/g, " ")}
                    </Badge>
                    <span className="text-xs text-neutral-500">
                      Declared: {formatSar(asset.ownerDeclaredValueHalalas)}
                    </span>
                  </div>
                </div>
                <Link href={`/inspector/report/${asset.id}`}>
                  <Button className="bg-amber-500 text-neutral-950 hover:bg-amber-400">
                    Inspect
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
        <RotateCcw className="w-5 h-5" />
        Return inspections
      </h2>
      {rentalsQuery.isLoading ? (
        <p className="text-neutral-500">Loading…</p>
      ) : returnRentals.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center text-neutral-500">
            No rentals awaiting return inspection.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {returnRentals.map((rental: Rental) => (
            <Card key={rental.id}>
              <CardContent className="p-5 flex items-center gap-4">
                <div className="shrink-0 w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <RotateCcw className="w-6 h-6 text-blue-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold">Rental #{rental.reference}</p>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <Badge className="bg-blue-100 text-blue-700 border-0">
                      under inspection
                    </Badge>
                    <span className="text-xs text-neutral-500">
                      Asset #{rental.assetId}
                    </span>
                    <span className="text-xs text-neutral-500">
                      {rental.startDate} → {rental.endDate}
                    </span>
                    <span className="text-xs font-semibold">
                      {formatSar(rental.totalPayableHalalas)}
                    </span>
                  </div>
                </div>
                <Link href={`/inspector/return/${rental.id}`}>
                  <Button className="bg-blue-600 text-white hover:bg-blue-500">
                    Return Inspect
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
