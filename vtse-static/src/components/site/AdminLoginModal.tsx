"use client";

import { useState, useEffect, useRef } from "react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Mail, Lock, KeyRound, ShieldCheck, Loader2, Cpu, ArrowLeft, X } from "lucide-react";
import { toast } from "sonner";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://vtse-api.vtse-rjt.workers.dev";

export default function AdminLoginModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [accessCode, setAccessCode] = useState("");
  const [totpCode, setTotpCode] = useState(["", "", "", "", "", ""]);
  const [totpRequired, setTotpRequired] = useState(false);
  const totpRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (!open) {
      setStep(1);
      setEmail("");
      setPassword("");
      setAccessCode("");
      setTotpCode(["", "", "", "", "", ""]);
      setTotpRequired(false);
    }
  }, [open]);

  const handleStep1 = async (e: React.FormEvent) => {
    e.preventDefault();
    setStep(2);
  };

  const handleStep2 = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/admin/auth`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, accessCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.totpRequired) {
          setTotpRequired(true);
          setStep(3);
          setTimeout(() => totpRefs.current[0]?.focus(), 100);
        } else {
          toast.error(data.error || "Authentication failed");
        }
        return;
      }
      localStorage.setItem("vtse_admin_token", data.token);
      // Set access cookie so _worker.js allows /admin/ access
      document.cookie = "vtse_admin_access=1; path=/; max-age=86400; SameSite=Strict";
      toast.success("Welcome to VTSE Admin Dashboard!");
      onClose();
      window.location.href = "/admin/";
    } catch {
      toast.error("Network error. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleStep3 = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const code = totpCode.join("");
      const res = await fetch(`${API_URL}/api/admin/auth`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, accessCode, totpCode: code }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Invalid TOTP code");
        setTotpCode(["", "", "", "", "", ""]);
        setTimeout(() => totpRefs.current[0]?.focus(), 100);
        return;
      }
      localStorage.setItem("vtse_admin_token", data.token);
      // Set access cookie so _worker.js allows /admin/ access
      document.cookie = "vtse_admin_access=1; path=/; max-age=86400; SameSite=Strict";
      toast.success("Welcome to VTSE Admin Dashboard!");
      onClose();
      window.location.href = "/admin/";
    } catch {
      toast.error("Network error. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleTotpChange = (index: number, value: string) => {
    if (!/^\d?$/.test(value)) return;
    const newCode = [...totpCode];
    newCode[index] = value;
    setTotpCode(newCode);
    if (value && index < 5) totpRefs.current[index + 1]?.focus();
  };

  const handleTotpKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !totpCode[index] && index > 0) {
      totpRefs.current[index - 1]?.focus();
    }
  };

  const handleTotpPaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (pasted.length > 0) {
      const newCode = ["", "", "", "", "", ""];
      for (let i = 0; i < pasted.length; i++) newCode[i] = pasted[i];
      setTotpCode(newCode);
      if (pasted.length === 6) totpRefs.current[5]?.focus();
      else totpRefs.current[pasted.length]?.focus();
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md p-0 overflow-hidden">
        <div className="bg-gradient-to-br from-teal-700 to-teal-900 p-6 text-white">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <DialogTitle className="text-xl font-bold">Admin Access</DialogTitle>
              <p className="text-teal-100 text-xs">
                {totpRequired ? "Secure 4-factor authentication" : "Secure 3-factor authentication"}
              </p>
            </div>
          </div>
        </div>

        <div className="p-6">
          {step === 1 && (
            <form onSubmit={handleStep1} className="space-y-4">
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1.5 block">Email</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="navin_vtse_93726@gmail.com" required className="w-full pl-10 pr-4 py-3 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40" />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1.5 block">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required className="w-full pl-10 pr-4 py-3 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40" />
                </div>
              </div>
              <button type="submit" disabled={loading} className="w-full bg-teal-600 text-white font-semibold py-3 rounded-xl hover:bg-teal-700 disabled:opacity-60 transition-colors flex items-center justify-center gap-2">
                {loading && <Loader2 className="w-4 h-4 animate-spin" />} Continue
              </button>
              <p className="text-xs text-slate-400 text-center">Step 1 of 3 — Email & Password</p>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={handleStep2} className="space-y-4">
              <div className="flex items-center gap-2 mb-2">
                <span className="flex items-center gap-1 text-xs text-teal-600 font-medium"><ShieldCheck size={12} /> Email ✓</span>
                <span className="text-slate-300">→</span>
                <span className="text-xs font-medium text-slate-500">Access Code</span>
                {totpRequired && (<><span className="text-slate-300">→</span><span className="text-xs font-medium text-slate-400">TOTP</span></>)}
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 mb-1.5 block">Access Code</label>
                <div className="relative">
                  <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input type="text" value={accessCode} onChange={(e) => setAccessCode(e.target.value)} placeholder="VTSE-XXXX-XXXXXXX" required autoFocus className="w-full pl-10 pr-4 py-3 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40 font-mono" />
                </div>
              </div>
              <button type="submit" disabled={loading} className="w-full bg-gradient-to-r from-teal-600 to-teal-700 text-white font-semibold py-3 rounded-xl hover:shadow-lg disabled:opacity-60 transition-all flex items-center justify-center gap-2">
                {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Verifying...</> : <><ShieldCheck size={16} /> Authenticate</>}
              </button>
              <button type="button" onClick={() => setStep(1)} className="w-full text-xs text-slate-400 hover:text-slate-600 flex items-center justify-center gap-1">
                <ArrowLeft size={12} /> Back to credentials
              </button>
              <p className="text-xs text-slate-400 text-center">Step 2 of 3 — Access Code (timing-attack protected)</p>
            </form>
          )}

          {step === 3 && (
            <form onSubmit={handleStep3} className="space-y-4">
              <div className="flex items-center gap-2 mb-2">
                <span className="flex items-center gap-1 text-xs text-teal-600 font-medium"><ShieldCheck size={12} /> Email ✓</span>
                <span className="text-slate-300">→</span>
                <span className="flex items-center gap-1 text-xs text-teal-600 font-medium"><ShieldCheck size={12} /> Access ✓</span>
                <span className="text-slate-300">→</span>
                <span className="text-xs font-medium text-slate-700">TOTP</span>
              </div>
              <div className="text-center py-2">
                <Cpu className="w-10 h-10 mx-auto text-teal-600 mb-2" />
                <p className="text-sm text-slate-600">Enter the 6-digit code from your Arduino hardware token.</p>
                <p className="text-xs text-slate-400 mt-1">Code valid for 2 minutes.</p>
              </div>
              <div className="flex justify-center gap-2" onPaste={handleTotpPaste}>
                {totpCode.map((digit, i) => (
                  <input key={i} ref={(el) => { totpRefs.current[i] = el; }} type="text" inputMode="numeric" maxLength={1} value={digit} onChange={(e) => handleTotpChange(i, e.target.value)} onKeyDown={(e) => handleTotpKeyDown(i, e)} autoFocus={i === 0} className="w-11 h-12 text-center text-xl font-bold rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-teal-500/40" />
                ))}
              </div>
              <button type="submit" disabled={loading || totpCode.join("").length !== 6} className="w-full bg-gradient-to-r from-teal-600 to-teal-700 text-white font-semibold py-3 rounded-xl hover:shadow-lg disabled:opacity-60 transition-all flex items-center justify-center gap-2">
                {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Verifying...</> : <><ShieldCheck size={16} /> Complete Login</>}
              </button>
              <button type="button" onClick={() => setStep(2)} className="w-full text-xs text-slate-400 hover:text-slate-600 flex items-center justify-center gap-1">
                <ArrowLeft size={12} /> Back to access code
              </button>
              <p className="text-xs text-slate-400 text-center">Step 3 of 3 — Hardware Token (TOTP, ±2 min tolerance)</p>
            </form>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
