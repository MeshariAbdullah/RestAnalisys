import React, { useState, useEffect } from "react";
import { useLocation } from "wouter";
import Layout from "../components/Layout";
import { Card, CardHeader, CardTitle, CardContent } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Badge } from "../components/ui/badge";
import { authApi, profileApi } from "../lib/api";
import type { User } from "../lib/api";

export default function Profile() {
  const [user, setUser] = useState<User | null>(null);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwMsg, setPwMsg] = useState("");
  const [pwSaving, setPwSaving] = useState(false);

  useEffect(() => {
    authApi.me().then((u) => {
      setUser(u);
      setFullName(u.fullName);
      setPhone(u.phoneE164 ?? "");
    });
  }, []);

  async function handleProfileSave() {
    setSaving(true);
    setMsg("");
    try {
      const updated = await profileApi.update({ fullName, phone: phone || undefined });
      setMsg("Profile updated");
      setUser((prev) => (prev ? { ...prev, fullName: updated.fullName, phoneE164: updated.phoneE164 } : prev));
    } catch (e: any) {
      setMsg(e.message ?? "Update failed");
    } finally {
      setSaving(false);
    }
  }

  async function handlePasswordChange() {
    setPwSaving(true);
    setPwMsg("");
    try {
      await profileApi.changePassword(currentPassword, newPassword);
      setPwMsg("Password changed successfully");
      setCurrentPassword("");
      setNewPassword("");
    } catch (e: any) {
      setPwMsg(e.message ?? "Password change failed");
    } finally {
      setPwSaving(false);
    }
  }

  if (!user) return <Layout><div className="p-6">Loading...</div></Layout>;

  return (
    <Layout>
      <div className="max-w-2xl mx-auto space-y-6 p-6">
        <h1 className="text-2xl font-bold">My Profile</h1>

        <Card>
          <CardHeader>
            <CardTitle>Account Info</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex gap-2 items-center">
              <span className="font-medium">Email:</span> {user.email}
            </div>
            <div className="flex gap-2 items-center">
              <span className="font-medium">Role:</span>
              <Badge variant="outline">{user.role}</Badge>
            </div>
            <div className="flex gap-2 items-center">
              <span className="font-medium">KYC:</span>
              <Badge variant={user.kycStatus === "verified" ? "default" : "secondary"}>
                {user.kycStatus}
              </Badge>
            </div>
            <div className="flex gap-2 items-center">
              <span className="font-medium">Nafath:</span>
              <Badge variant={user.nafathVerified ? "default" : "secondary"}>
                {user.nafathVerified ? "Verified" : "Not verified"}
              </Badge>
            </div>
            <div className="flex gap-2 items-center">
              <span className="font-medium">Trust Score:</span>
              <span>{user.trustScore}/100</span>
              <Badge variant="outline">{user.riskCategory}</Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Edit Profile</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Full Name</Label>
              <Input value={fullName} onChange={(e) => setFullName(e.target.value)} />
            </div>
            <div>
              <Label>Phone (Saudi +9665...)</Label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+9665XXXXXXXX" />
            </div>
            {msg && <p className="text-sm text-muted-foreground">{msg}</p>}
            <Button onClick={handleProfileSave} disabled={saving}>
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Change Password</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Current Password</Label>
              <Input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
            </div>
            <div>
              <Label>New Password</Label>
              <Input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Min 8 chars, upper + lower + digit" />
            </div>
            {pwMsg && <p className="text-sm text-muted-foreground">{pwMsg}</p>}
            <Button onClick={handlePasswordChange} disabled={pwSaving || !currentPassword || !newPassword}>
              {pwSaving ? "Changing..." : "Change Password"}
            </Button>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
