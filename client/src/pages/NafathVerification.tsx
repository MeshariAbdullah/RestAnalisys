import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { authApi, User } from "@/lib/api";
import { getCurrentUser, saveSession } from "@/lib/auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Shield, CheckCircle, Loader2, AlertCircle, Fingerprint } from "lucide-react";

export default function NafathVerification() {
  const user = getCurrentUser();
  const queryClient = useQueryClient();
  const [nationalId, setNationalId] = useState(user?.nationalId ?? "");
  const [error, setError] = useState("");
  const [verificationStarted, setVerificationStarted] = useState(false);

  const { data: freshUser } = useQuery({
    queryKey: ["me"],
    queryFn: authApi.me,
    refetchInterval: verificationStarted ? 3000 : false,
  });

  const currentUser = freshUser ?? user;
  const isVerified = currentUser?.nafathVerified;

  const nafathMutation = useMutation({
    mutationFn: (nid: string) => authApi.nafathVerify(nid),
    onSuccess: (data) => {
      setVerificationStarted(true);
      setError("");
      if (data.status === "VERIFIED" && freshUser) {
        const token = localStorage.getItem("auth_token");
        if (token) {
          saveSession(token, { ...freshUser, nafathVerified: true });
        }
        queryClient.invalidateQueries({ queryKey: ["me"] });
      }
    },
    onError: (err: Error) => {
      setError(err.message);
    },
  });

  const isValidNationalId = /^[12]\d{9}$/.test(nationalId);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isValidNationalId) {
      setError("National ID must be 10 digits starting with 1 or 2");
      return;
    }
    setError("");
    nafathMutation.mutate(nationalId);
  }

  if (isVerified) {
    return (
      <div className="p-8 max-w-lg mx-auto">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <CardTitle className="text-lg">Nafath Verified</CardTitle>
                <CardDescription>Your identity has been verified via Nafath</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                <span className="text-sm text-green-800">Identity Status</span>
                <Badge className="bg-green-500">Verified</Badge>
              </div>
              {currentUser?.nationalId && (
                <div className="flex items-center justify-between p-3 bg-neutral-50 rounded-lg">
                  <span className="text-sm text-neutral-600">National ID</span>
                  <span className="text-sm font-mono">
                    {"•".repeat(6)}{currentUser.nationalId.slice(-4)}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between p-3 bg-neutral-50 rounded-lg">
                <span className="text-sm text-neutral-600">KYC Status</span>
                <Badge variant={currentUser?.kycStatus === "verified" ? "default" : "secondary"}>
                  {currentUser?.kycStatus ?? "unverified"}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-lg mx-auto">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-amber-100 rounded-full flex items-center justify-center">
              <Fingerprint className="w-6 h-6 text-amber-600" />
            </div>
            <div>
              <CardTitle className="text-lg">Nafath Identity Verification</CardTitle>
              <CardDescription>
                Required before renting or signing legal commitments
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="mb-6 p-4 bg-blue-50 border border-blue-100 rounded-lg">
            <div className="flex items-start gap-3">
              <Shield className="w-5 h-5 text-blue-600 mt-0.5 shrink-0" />
              <div className="text-sm text-blue-800">
                <p className="font-medium mb-1">Why is this required?</p>
                <p>
                  MLR requires Nafath identity verification to comply with Saudi
                  regulations. This ensures all rental agreements and Nafith
                  Sanads (promissory notes) are legally binding.
                </p>
              </div>
            </div>
          </div>

          {verificationStarted && nafathMutation.isSuccess ? (
            <div className="text-center py-6 space-y-4">
              <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto">
                <Loader2 className="w-8 h-8 text-amber-600 animate-spin" />
              </div>
              <div>
                <h3 className="font-semibold">Verification in Progress</h3>
                <p className="text-sm text-neutral-500 mt-1">
                  Open your Nafath app and approve the verification request.
                  This page will update automatically.
                </p>
              </div>
              <p className="text-xs text-neutral-400">
                In development mode, verification is auto-approved.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="nationalId">Saudi National ID / Iqama Number</Label>
                <Input
                  id="nationalId"
                  type="text"
                  placeholder="e.g. 1XXXXXXXXX"
                  value={nationalId}
                  onChange={(e) => {
                    setNationalId(e.target.value.replace(/\D/g, "").slice(0, 10));
                    setError("");
                  }}
                  className="mt-1 font-mono"
                  maxLength={10}
                />
                <p className="text-xs text-neutral-500 mt-1">
                  10 digits starting with 1 (citizen) or 2 (resident)
                </p>
              </div>

              {error && (
                <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-100 rounded-lg">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                  <span className="text-sm text-red-700">{error}</span>
                </div>
              )}

              <Button
                type="submit"
                className="w-full bg-amber-500 hover:bg-amber-600 text-neutral-950"
                disabled={!isValidNationalId || nafathMutation.isPending}
              >
                {nafathMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Initiating...
                  </>
                ) : (
                  <>
                    <Fingerprint className="w-4 h-4 mr-2" />
                    Verify with Nafath
                  </>
                )}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
