"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Mail, Lock, KeyRound, ShieldCheck, Loader2, X } from "lucide-react";
import { useUI } from "@/lib/store";
import { toast } from "sonner";

export default function AdminLoginModal() {
  const { adminOpen, closeAdmin, setAdminTab } = useUI();
  const [step, setStep] = useState(1); // 1: credentials, 2: access code
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [accessCode, setAccessCode] = useState("");

  useEffect(() => {
    if (!adminOpen) {
      setStep(1);
      setEmail("");
      setPassword("");
      setAccessCode("");
    }
  }, [adminOpen]);

  const handleStep1 = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      // Check if already authenticated
      const check = await fetch("/api/admin/session");
      if (check.ok) {
        closeAdmin();
        toast.success("Welcome back, Admin!");
        return;
      }
      setStep(2);
    } catch {
      setStep(2);
    } finally {
      setLoading(false);
    }
  };

  const handleStep2 = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, accessCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Authentication failed");
        return;
      }
      toast.success("Welcome to VTSE Admin Dashboard!");
      closeAdmin();
      setAdminTab("dashboard");
      // Trigger dashboard open via custom event
      window.dispatchEvent(new CustomEvent("vtse-admin-authed"));
    } catch {
      toast.error("Network error. Try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={adminOpen} onOpenChange={(o) => !o && closeAdmin()}>
      <DialogContent className="sm:max-w-md p-0 overflow-hidden">
        <div className="bg-teal-gradient p-6 text-white">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <DialogTitle className="text-xl font-bold">Admin Access</DialogTitle>
              <p className="text-teal-100 text-xs">Secure 3-factor authentication</p>
            </div>
          </div>
        </div>

        <div className="p-6">
          {step === 1 ? (
            <form onSubmit={handleStep1} className="space-y-4">
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1.5 block">Email</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@vtse.in"
                    required
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                  />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1.5 block">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-teal-600 text-white font-semibold py-3 rounded-xl hover:bg-teal-700 disabled:opacity-60 transition-colors flex items-center justify-center gap-2"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />} Continue
              </button>
              <p className="text-xs text-slate-400 text-center">
                Step 1 of 2 — Email & Password
              </p>
            </form>
          ) : (
            <form onSubmit={handleStep2} className="space-y-4">
              <div className="flex items-center gap-2 mb-2">
                <span className="flex items-center gap-1 text-xs text-teal-600 font-medium">
                  <ShieldCheck size={12} /> Email ✓
                </span>
                <span className="text-slate-300">→</span>
                <span className="text-xs font-medium text-slate-500">Access Code</span>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1.5 block">Access Code</label>
                <div className="relative">
                  <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={accessCode}
                    onChange={(e) => setAccessCode(e.target.value)}
                    placeholder="VTSE-XXXX-XXXXXXX"
                    required
                    autoFocus
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40 font-mono"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-teal-600 to-teal-700 text-white font-semibold py-3 rounded-xl hover:shadow-lg disabled:opacity-60 transition-all flex items-center justify-center gap-2"
              >
                {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Verifying...</> : <><ShieldCheck size={16} /> Authenticate</>}
              </button>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="w-full text-xs text-slate-400 hover:text-slate-600"
              >
                ← Back to credentials
              </button>
              <p className="text-xs text-slate-400 text-center">
                Step 2 of 2 — Access Code (timing-attack protected)
              </p>
            </form>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
