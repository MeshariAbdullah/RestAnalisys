import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { User, Shield, Phone, MapPin, Key, CheckCircle, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { authApi, profileApi, type User as UserType } from "@/lib/api";
import { saveSession, getCurrentUser } from "@/lib/auth";

export default function Profile() {
  const queryClient = useQueryClient();
  const { data: user, isLoading } = useQuery({
    queryKey: ["me"],
    queryFn: authApi.me,
  });

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [profileMsg, setProfileMsg] = useState("");
  const [pwMsg, setPwMsg] = useState("");

  React.useEffect(() => {
    if (user) {
      setFullName(user.fullName);
      setPhone(user.phoneE164 ?? "");
    }
  }, [user]);

  const profileMutation = useMutation({
    mutationFn: () =>
      profileApi.update({
        fullName: fullName !== user?.fullName ? fullName : undefined,
        phoneE164: phone !== (user?.phoneE164 ?? "") ? phone : undefined,
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(["me"], updated);
      const stored = getCurrentUser();
      if (stored) {
        saveSession(localStorage.getItem("auth_token")!, { ...stored, ...updated });
      }
      setProfileMsg("Profile updated");
      setTimeout(() => setProfileMsg(""), 3000);
    },
    onError: (e: Error) => setProfileMsg(e.message),
  });

  const passwordMutation = useMutation({
    mutationFn: () => profileApi.changePassword(currentPw, newPw),
    onSuccess: () => {
      setPwMsg("Password changed");
      setCurrentPw("");
      setNewPw("");
      setTimeout(() => setPwMsg(""), 3000);
    },
    onError: (e: Error) => setPwMsg(e.message),
  });

  if (isLoading) {
    return (
      <div className="p-8 max-w-3xl mx-auto">
        <div className="h-64 rounded-xl bg-neutral-100 animate-pulse" />
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="p-8 max-w-3xl mx-auto space-y-6">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Profile</h1>
        <p className="text-neutral-500 mt-1">Manage your account details</p>
      </header>

      {/* Identity card */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-14 h-14 rounded-full bg-amber-100 flex items-center justify-center">
              <User className="w-7 h-7 text-amber-600" />
            </div>
            <div>
              <p className="text-lg font-semibold">{user.fullName}</p>
              <p className="text-sm text-neutral-500">{user.email}</p>
            </div>
            <Badge className="ml-auto capitalize">{user.role.replace("_", " ")}</Badge>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-neutral-400" />
              <span>KYC: </span>
              <Badge
                variant={user.kycStatus === "verified" ? "default" : "outline"}
                className="text-xs"
              >
                {user.kycStatus}
              </Badge>
            </div>
            <div className="flex items-center gap-2">
              {user.nafathVerified ? (
                <CheckCircle className="w-4 h-4 text-green-500" />
              ) : (
                <AlertCircle className="w-4 h-4 text-amber-500" />
              )}
              <span>Nafath: {user.nafathVerified ? "Verified" : "Pending"}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-neutral-400">Trust:</span>
              <span className="font-medium">{user.trustScore}/100</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-neutral-400">Risk:</span>
              <Badge variant="outline" className="text-xs capitalize">
                {user.riskCategory}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Edit profile */}
      <Card>
        <CardContent className="p-6">
          <h2 className="text-lg font-semibold mb-4">Edit profile</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              profileMutation.mutate();
            }}
            className="space-y-4"
          >
            <div>
              <Label htmlFor="fullName">Full name</Label>
              <Input
                id="fullName"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="phone">Phone (Saudi mobile)</Label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                <Input
                  id="phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+9665XXXXXXXX"
                  className="pl-9"
                />
              </div>
            </div>
            {profileMsg && (
              <p className={`text-sm ${profileMsg.includes("updated") ? "text-green-600" : "text-red-600"}`}>
                {profileMsg}
              </p>
            )}
            <Button type="submit" disabled={profileMutation.isPending}>
              {profileMutation.isPending ? "Saving…" : "Save changes"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Change password */}
      <Card>
        <CardContent className="p-6">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Key className="w-5 h-5" />
            Change password
          </h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              passwordMutation.mutate();
            }}
            className="space-y-4"
          >
            <div>
              <Label htmlFor="currentPw">Current password</Label>
              <Input
                id="currentPw"
                type="password"
                value={currentPw}
                onChange={(e) => setCurrentPw(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="newPw">New password</Label>
              <Input
                id="newPw"
                type="password"
                value={newPw}
                onChange={(e) => setNewPw(e.target.value)}
                placeholder="Min 8 characters"
              />
            </div>
            {pwMsg && (
              <p className={`text-sm ${pwMsg.includes("changed") ? "text-green-600" : "text-red-600"}`}>
                {pwMsg}
              </p>
            )}
            <Button
              type="submit"
              variant="outline"
              disabled={passwordMutation.isPending || !currentPw || newPw.length < 8}
            >
              {passwordMutation.isPending ? "Updating…" : "Update password"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
