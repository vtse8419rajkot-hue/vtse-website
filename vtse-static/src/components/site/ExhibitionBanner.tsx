"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Gift, Clock } from "lucide-react";

const REGISTRATION_URL = "https://khadhyakhurak.com/visitor-registration";
const COUNTDOWN_SECONDS = 30;

export default function ExhibitionBanner() {
  const [dismissed, setDismissed] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [opened, setOpened] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const d = typeof window !== "undefined" ? sessionStorage.getItem("vtse_exh_dismissed") : null;
    if (d === "1") setDismissed(true);
  }, []);

  useEffect(() => {
    if (countdown === null) return;
    if (countdown <= 0) {
      window.open(REGISTRATION_URL, "_blank", "noopener,noreferrer");
      setOpened(true);
      setCountdown(null);
      return;
    }
    const t = setTimeout(() => setCountdown(countdown - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  const handleRegister = () => {
    if (countdown !== null) return;
    setCountdown(COUNTDOWN_SECONDS);
  };

  const handleDismiss = () => {
    setDismissed(true);
    try { sessionStorage.setItem("vtse_exh_dismissed", "1"); } catch {}
  };

  if (!mounted || dismissed) return null;

  return (
    <>
      <AnimatePresence>
        {!opened && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: -20 }}
            transition={{ duration: 0.4, delay: 0.3 }}
            className="fixed top-16 right-2 sm:right-4 z-40 w-[150px] sm:w-[200px]"
          >
            <div className="relative bg-gradient-to-br from-red-600 via-red-700 to-red-800 rounded-2xl shadow-2xl border-2 border-amber-400 overflow-hidden">
              <div className="absolute inset-0 bg-amber-400/20 animate-pulse" />
              <button onClick={handleDismiss} className="absolute top-1 right-1 z-10 w-6 h-6 rounded-full bg-black/30 hover:bg-black/50 flex items-center justify-center text-white transition-colors" aria-label="Close">
                <X size={14} />
              </button>
              <div className="relative p-2.5 sm:p-3.5 text-center">
                <div className="w-full h-16 sm:h-20 mb-2 rounded-lg overflow-hidden bg-white flex items-center justify-center">
                  <img src="/images/exhibition-logo.png" alt="Exhibition Registration" className="w-full h-full object-contain" />
                </div>
                <p className="text-white font-bold text-[10px] sm:text-xs uppercase tracking-wide mb-0.5">Khadya Khurak Exhibition</p>
                <p className="text-amber-200 text-[8px] sm:text-[10px] mb-2">Visit our stall & get exclusive offers!</p>
                {countdown !== null ? (
                  <div className="bg-white rounded-lg py-1.5 px-2 mb-1">
                    <div className="flex items-center justify-center gap-1 text-red-700">
                      <Clock size={12} className="animate-pulse" />
                      <span className="text-lg sm:text-xl font-bold tabular-nums">{countdown}</span>
                    </div>
                    <p className="text-[8px] sm:text-[9px] text-slate-500 mt-0.5">Opening...</p>
                  </div>
                ) : (
                  <button onClick={handleRegister} className="w-full bg-amber-400 hover:bg-amber-300 text-red-900 font-bold text-[10px] sm:text-xs py-1.5 px-2 rounded-lg shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-1 animate-bounce">
                    <Gift size={12} /> FREE REGISTRATION
                  </button>
                )}
                <p className="text-amber-100/70 text-[7px] sm:text-[8px] mt-1">Click to register FREE</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {countdown !== null && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }} className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden">
              <div className="bg-gradient-to-r from-red-600 to-red-800 p-6 text-center">
                <div className="w-24 h-24 mx-auto mb-3 rounded-2xl overflow-hidden bg-white">
                  <img src="/images/exhibition-logo.png" alt="Exhibition" className="w-full h-full object-contain" />
                </div>
                <h2 className="text-white font-bold text-xl mb-1">FREE Registration Opening!</h2>
                <p className="text-amber-200 text-sm">Khadya Khurak Exhibition</p>
              </div>
              <div className="p-6 text-center">
                <div className="mb-4">
                  <div className="text-5xl font-bold text-red-600 tabular-nums mb-1">{countdown}</div>
                  <p className="text-slate-500 text-sm">seconds</p>
                </div>
                <div className="w-full bg-slate-200 rounded-full h-2 mb-4 overflow-hidden">
                  <div className="bg-gradient-to-r from-red-600 to-amber-500 h-full rounded-full transition-all duration-1000 ease-linear" style={{ width: `${((COUNTDOWN_SECONDS - countdown) / COUNTDOWN_SECONDS) * 100}%` }} />
                </div>
                <p className="text-slate-600 text-sm mb-4">Your FREE visitor registration will open in a new tab shortly. Please don&apos;t close this window.</p>
                <button onClick={() => { setCountdown(null); setOpened(false); }} className="text-slate-400 hover:text-slate-600 text-xs underline">Cancel</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
