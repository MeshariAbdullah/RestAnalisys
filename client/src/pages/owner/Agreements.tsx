import React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  FileSignature,
  CheckCircle,
  Clock,
  Plus,
  Shield,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ownerAgreementsApi } from "@/lib/api";

interface Agreement {
  id: number;
  ownerId: number;
  version: string;
  commissionPct: number;
  guaranteeAccepted: boolean;
  signedAt?: string;
  signedIp?: string;
  effectiveFrom: string;
  effectiveUntil?: string;
  createdAt: string;
}

export default function Agreements() {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["owner-agreements"],
    queryFn: () => ownerAgreementsApi.mine(),
  });

  const createMutation = useMutation({
    mutationFn: () => ownerAgreementsApi.create(),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["owner-agreements"] }),
  });

  const signMutation = useMutation({
    mutationFn: (agreementId: number) =>
      ownerAgreementsApi.sign(agreementId),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["owner-agreements"] }),
  });

  const agreements: Agreement[] = data ?? [];
  const hasUnsigned = agreements.some((a) => !a.signedAt);
  const hasActive = agreements.some((a) => a.signedAt);

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <FileSignature className="w-8 h-8" />
            Consignment agreements
          </h1>
          <p className="text-neutral-500 mt-1">
            Manage your platform consignment agreements.
          </p>
        </div>
        {!hasUnsigned && (
          <Button
            onClick={() => createMutation.mutate()}
            disabled={createMutation.isPending}
            className="bg-amber-500 text-neutral-950 hover:bg-amber-400"
          >
            <Plus className="w-4 h-4 mr-1.5" />
            {hasActive ? "Renew agreement" : "Create agreement"}
          </Button>
        )}
      </div>

      {!hasActive && !hasUnsigned && (
        <Card className="mb-6 border-amber-200 bg-amber-50/50">
          <CardContent className="p-6 flex items-start gap-4">
            <Shield className="w-8 h-8 text-amber-500 flex-shrink-0 mt-1" />
            <div>
              <h3 className="font-semibold mb-1">
                Agreement required before submitting assets
              </h3>
              <p className="text-sm text-neutral-600">
                Before you can submit luxury items for rental, you need to sign a
                consignment agreement. This covers the platform's commission
                structure, handling responsibilities, and guarantee terms.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="h-24 rounded-lg bg-neutral-100 animate-pulse" />
          ))}
        </div>
      ) : agreements.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center text-neutral-500">
            <FileSignature className="w-12 h-12 mx-auto mb-3 text-neutral-300" />
            <p>No agreements yet. Create one to get started.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {agreements.map((agreement) => (
            <Card
              key={agreement.id}
              className={
                !agreement.signedAt
                  ? "border-amber-300 shadow-amber-100/50 shadow-md"
                  : ""
              }
            >
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <span className="font-semibold text-lg">
                        Agreement v{agreement.version}
                      </span>
                      {agreement.signedAt ? (
                        <Badge className="bg-green-100 text-green-700 border-0">
                          <CheckCircle className="w-3 h-3 mr-1" />
                          Signed
                        </Badge>
                      ) : (
                        <Badge className="bg-amber-100 text-amber-700 border-0">
                          <Clock className="w-3 h-3 mr-1" />
                          Awaiting signature
                        </Badge>
                      )}
                    </div>

                    <div className="text-sm text-neutral-500 space-y-1">
                      <p>
                        Commission: <span className="font-medium text-neutral-700">{agreement.commissionPct}%</span>
                      </p>
                      <p>
                        Effective from:{" "}
                        {new Date(agreement.effectiveFrom).toLocaleDateString()}
                      </p>
                      {agreement.effectiveUntil && (
                        <p>
                          Expires:{" "}
                          {new Date(agreement.effectiveUntil).toLocaleDateString()}
                        </p>
                      )}
                      {agreement.signedAt && (
                        <p>
                          Signed on:{" "}
                          {new Date(agreement.signedAt).toLocaleString()}
                        </p>
                      )}
                    </div>
                  </div>

                  {!agreement.signedAt && (
                    <Button
                      onClick={() => signMutation.mutate(agreement.id)}
                      disabled={signMutation.isPending}
                      className="bg-amber-500 text-neutral-950 hover:bg-amber-400"
                    >
                      <FileSignature className="w-4 h-4 mr-1.5" />
                      Sign agreement
                    </Button>
                  )}
                </div>

                {!agreement.signedAt && (
                  <div className="mt-4 p-4 bg-neutral-50 rounded-lg text-sm text-neutral-600">
                    <p className="font-medium mb-2">By signing, you agree to:</p>
                    <ul className="space-y-1 list-disc list-inside">
                      <li>
                        Platform commission of {agreement.commissionPct}% on
                        rental income
                      </li>
                      <li>
                        Professional handling, inspection and secure storage of
                        your items
                      </li>
                      <li>
                        Platform insurance coverage during the rental period
                      </li>
                      <li>
                        Minimum 30-day listing period after item approval
                      </li>
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
