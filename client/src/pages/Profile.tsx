import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  User as UserIcon,
  Shield,
  CheckCircle,
  XCircle,
  Clock,
  Phone,
  Mail,
  Calendar,
  Edit3,
  Save,
  X,
  BadgeCheck,
  AlertTriangle,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { authApi } from "@/lib/api";

const RISK_COLORS: Record<string, string> = {
  low: "bg-green-100 text-green-800",
  medium: "bg-amber-100 text-amber-800",
  high: "bg-orange-100 text-orange-800",
  ultra_high: "bg-red-100 text-red-800",
};

const KYC_COLORS: Record<string, { bg: string; icon: typeof CheckCircle }> = {
  verified: { bg: "bg-green-100 text-green-800", icon: CheckCircle },
  pending: { bg: "bg-amber-100 text-amber-800", icon: Clock },
  unverified: { bg: "bg-neutral-100 text-neutral-600", icon: XCircle },
  rejected: { bg: "bg-red-100 text-red-700", icon: XCircle },
};

function VerificationBadge({
  verified,
  label,
}: {
  verified: boolean;
  label: string;
}) {
  return (
    <div className="flex items-center gap-2">
      {verified ? (
        <CheckCircle className="w-4 h-4 text-green-600" />
      ) : (
        <XCircle className="w-4 h-4 text-neutral-400" />
      )}
      <span className="text-sm">{label}</span>
      <Badge
        className={`text-xs border-0 ${
          verified
            ? "bg-green-100 text-green-800 hover:bg-green-100"
            : "bg-neutral-100 text-neutral-500 hover:bg-neutral-100"
        }`}
      >
        {verified ? "Verified" : "Not verified"}
      </Badge>
    </div>
  );
}

export default function Profile() {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [formName, setFormName] = useState("");
  const [formPhone, setFormPhone] = useState("");

  const { data: profile, isLoading } = useQuery({
    queryKey: ["profile"],
    queryFn: () => authApi.profile(),
  });

  const mutation = useMutation({
    mutationFn: (data: { fullName?: string; phoneE164?: string }) =>
      authApi.updateProfile(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      setEditing(false);
    },
  });

  function startEditing() {
    if (!profile) return;
    setFormName(profile.fullName);
    setFormPhone(profile.phoneE164 ?? "");
    setEditing(true);
  }

  function handleSave() {
    const data: { fullName?: string; phoneE164?: string } = {};
    if (formName && formName !== profile?.fullName) data.fullName = formName;
    if (formPhone && formPhone !== (profile?.phoneE164 ?? ""))
      data.phoneE164 = formPhone;
    if (Object.keys(data).length === 0) {
      setEditing(false);
      return;
    }
    mutation.mutate(data);
  }

  if (isLoading) {
    return (
      <div className="p-8 max-w-4xl mx-auto space-y-6">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="h-40 rounded-xl bg-neutral-100 animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <p className="text-neutral-500">Could not load profile.</p>
      </div>
    );
  }

  const kycMeta = KYC_COLORS[profile.kycStatus] ?? KYC_COLORS.unverified;
  const KycIcon = kycMeta.icon;
  const riskColor = RISK_COLORS[profile.riskCategory] ?? RISK_COLORS.medium;
  const memberSince = new Date(profile.createdAt).toLocaleDateString("en-SA", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold mb-2">My Profile</h1>
      <p className="text-neutral-500 mb-8">
        View your account details and verification status.
      </p>

      <div className="grid gap-6 md:grid-cols-2">
        {/* User Info */}
        <Card className="md:col-span-2">
          <CardContent className="p-6">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 bg-amber-500 rounded-full flex items-center justify-center shrink-0">
                  <UserIcon className="w-7 h-7 text-neutral-950" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold">{profile.fullName}</h2>
                  <p className="text-neutral-500 text-sm">{profile.email}</p>
                  <Badge className="mt-1 bg-neutral-900 text-white hover:bg-neutral-900 border-0">
                    {profile.role.replace(/_/g, " ")}
                  </Badge>
                </div>
              </div>
              {!editing && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={startEditing}
                  className="gap-2"
                >
                  <Edit3 className="w-4 h-4" /> Edit
                </Button>
              )}
            </div>

            {editing && (
              <div className="mt-6 p-4 border rounded-lg bg-neutral-50 space-y-4">
                <div>
                  <Label htmlFor="edit-name">Full Name</Label>
                  <Input
                    id="edit-name"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="edit-phone">Phone (E.164)</Label>
                  <Input
                    id="edit-phone"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    placeholder="+9665XXXXXXXX"
                    className="mt-1"
                  />
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={handleSave}
                    disabled={mutation.isPending}
                    className="gap-2 bg-amber-500 text-neutral-950 hover:bg-amber-400"
                  >
                    <Save className="w-4 h-4" />
                    {mutation.isPending ? "Saving…" : "Save"}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setEditing(false)}
                    className="gap-2"
                  >
                    <X className="w-4 h-4" /> Cancel
                  </Button>
                </div>
                {mutation.isError && (
                  <p className="text-sm text-red-600">
                    {(mutation.error as Error).message}
                  </p>
                )}
              </div>
            )}

            <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div className="flex items-center gap-2 text-neutral-600">
                <Mail className="w-4 h-4" />
                <span className="truncate">{profile.email}</span>
              </div>
              <div className="flex items-center gap-2 text-neutral-600">
                <Phone className="w-4 h-4" />
                <span>{profile.phoneE164 ?? "Not set"}</span>
              </div>
              <div className="flex items-center gap-2 text-neutral-600">
                <Shield className="w-4 h-4" />
                <span>ID: {profile.nationalId ?? "Not linked"}</span>
              </div>
              <div className="flex items-center gap-2 text-neutral-600">
                <Calendar className="w-4 h-4" />
                <span>{memberSince}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Verification Status */}
        <Card>
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <BadgeCheck className="w-5 h-5 text-amber-500" />
              Verification Status
            </h3>
            <div className="space-y-3">
              <VerificationBadge
                verified={profile.nafathVerified}
                label="Nafath Identity"
              />
              <VerificationBadge
                verified={profile.phoneVerified}
                label="Phone Number"
              />
              <VerificationBadge
                verified={profile.emailVerified}
                label="Email Address"
              />
              <div className="flex items-center gap-2 pt-2 border-t">
                <KycIcon className="w-4 h-4" />
                <span className="text-sm">KYC Status</span>
                <Badge
                  className={`text-xs border-0 ${kycMeta.bg} hover:${kycMeta.bg}`}
                >
                  {profile.kycStatus}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Risk Profile */}
        <Card>
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              Risk Profile
            </h3>
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-neutral-600">Trust Score</span>
                  <span className="text-2xl font-bold">
                    {profile.trustScore}
                    <span className="text-sm text-neutral-400 font-normal">
                      /100
                    </span>
                  </span>
                </div>
                <Progress value={profile.trustScore} className="h-2" />
              </div>
              <div className="flex items-center justify-between pt-2 border-t">
                <span className="text-sm text-neutral-600">Risk Category</span>
                <Badge
                  className={`border-0 ${riskColor} hover:${riskColor}`}
                >
                  {profile.riskCategory.replace(/_/g, " ")}
                </Badge>
              </div>
              {profile.isBlocked && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                  Your account is currently blocked. Contact support for
                  assistance.
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
