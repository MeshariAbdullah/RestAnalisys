import React, { useState, useEffect } from "react";
import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { authApi, profileApi, type User } from "@/lib/api";
import { getCurrentUser, saveSession } from "@/lib/auth";
import { Shield, Phone, Mail, KeyRound, User as UserIcon } from "lucide-react";

export default function Profile() {
  const cached = getCurrentUser();
  const [user, setUser] = useState<User | null>(cached);
  const [fullName, setFullName] = useState(cached?.fullName ?? "");
  const [phone, setPhone] = useState(cached?.phoneE164 ?? "");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [pwMsg, setPwMsg] = useState("");
  const [pwSaving, setPwSaving] = useState(false);

  useEffect(() => {
    authApi
      .me()
      .then((u) => {
        setUser(u);
        setFullName(u.fullName);
        setPhone(u.phoneE164 ?? "");
      })
      .catch(() => {});
  }, []);

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg("");
    try {
      const updated = await profileApi.update({ fullName, phone: phone || undefined });
      setUser(updated);
      const token = localStorage.getItem("auth_token");
      if (token) saveSession(token, updated);
      setMsg("Profile updated");
    } catch (err: any) {
      setMsg(err.message ?? "Update failed");
    } finally {
      setSaving(false);
    }
  }

  async function handlePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwSaving(true);
    setPwMsg("");
    try {
      const { token } = await profileApi.changePassword(currentPw, newPw);
      if (user) saveSession(token, user);
      setPwMsg("Password changed");
      setCurrentPw("");
      setNewPw("");
    } catch (err: any) {
      setPwMsg(err.message ?? "Failed");
    } finally {
      setPwSaving(false);
    }
  }

  return (
    <Layout>
      <div className="p-6 max-w-2xl mx-auto space-y-6">
        <h1 className="text-2xl font-bold">My Profile</h1>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserIcon className="w-5 h-5" /> Account Info
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-neutral-400" />
              <span className="text-sm">{user?.email}</span>
            </div>
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-neutral-400" />
              <Badge variant="outline" className="capitalize">{user?.role?.replace("_", " ")}</Badge>
              {user?.nafathVerified && <Badge className="bg-green-100 text-green-700">Nafath Verified</Badge>}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-neutral-500">Trust Score:</span>
              <span className="font-semibold">{user?.trustScore ?? 0}</span>
              <Badge variant="outline" className="capitalize">{user?.riskCategory}</Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Edit Profile</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleUpdate} className="space-y-4">
              <div>
                <Label htmlFor="fullName">Full Name</Label>
                <Input id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="phone">Phone (Saudi)</Label>
                <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+9665XXXXXXXX" />
              </div>
              {msg && <p className="text-sm text-amber-600">{msg}</p>}
              <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save Changes"}</Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="w-5 h-5" /> Change Password
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePassword} className="space-y-4">
              <div>
                <Label htmlFor="currentPw">Current Password</Label>
                <Input id="currentPw" type="password" value={currentPw} onChange={(e) => setCurrentPw(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="newPw">New Password</Label>
                <Input id="newPw" type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} />
              </div>
              {pwMsg && <p className="text-sm text-amber-600">{pwMsg}</p>}
              <Button type="submit" disabled={pwSaving}>{pwSaving ? "Changing..." : "Change Password"}</Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
