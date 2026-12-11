"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

export default function Loader() {
  const [progress, setProgress] = useState(0);
  const [loading, setLoading] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    // Premium loader — animate progress 0→100 over ~1.4s, then fade
    const start = Date.now();
    const duration = 1400;
    let raf = 0;
    const tick = () => {
      const elapsed = Date.now() - start;
      const pct = Math.min(100, Math.round((elapsed / duration) * 100));
      setProgress(pct);
      if (pct < 100) {
        raf = requestAnimationFrame(tick);
      } else {
        setTimeout(() => setLoading(false), 250);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <AnimatePresence>
      {loading && mounted && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-gradient-to-br from-[#0F2B23] via-[#0d6b6b] to-[#062f2f]" suppressHydrationWarning
        >
          {/* Animated background circles */}
          <div className="absolute inset-0 overflow-hidden">
            <motion.div
              animate={{ scale: [1, 1.2, 1], opacity: [0.1, 0.2, 0.1] }}
              transition={{ duration: 3, repeat: Infinity }}
              className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-teal-400/20 blur-3xl"
            />
            <motion.div
              animate={{ scale: [1.2, 1, 1.2], opacity: [0.15, 0.25, 0.15] }}
              transition={{ duration: 3, repeat: Infinity, delay: 0.5 }}
              className="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full bg-amber-500/20 blur-3xl"
            />
          </div>

          {/* Progress bar — top */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-white/10">
            <motion.div
              className="h-full bg-gradient-to-r from-amber-400 via-amber-500 to-amber-400"
              style={{ width: `${progress}%` }}
            />
          </div>

          {/* Center content */}
          <div className="relative flex flex-col items-center">
            {/* Dual rotating rings + floating logo */}
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1, y: [0, -8, 0] }}
              transition={{
                scale: { duration: 0.4 },
                opacity: { duration: 0.4 },
                y: { duration: 2.5, repeat: Infinity, ease: "easeInOut" },
              }}
              className="relative"
            >
              {/* Outer rotating ring */}
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                className="absolute inset-0 -m-6"
              >
                <div className="w-full h-full rounded-full border-2 border-transparent border-t-amber-400 border-r-amber-400/50" />
              </motion.div>

              {/* Inner counter-rotating ring */}
              <motion.div
                animate={{ rotate: -360 }}
                transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                className="absolute inset-0 -m-3"
              >
                <div className="w-full h-full rounded-full border-2 border-transparent border-b-teal-300 border-l-teal-300/50" />
              </motion.div>

              {/* Pulsing ring */}
              <motion.div
                animate={{ scale: [1, 1.18, 1], opacity: [0.5, 0, 0.5] }}
                transition={{ duration: 1.5, repeat: Infinity }}
                className="absolute inset-0 -m-2 rounded-full border-2 border-teal-300"
              />

              {/* Logo */}
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-white p-3 shadow-2xl flex items-center justify-center">
                <img
                  src="/vtse-logo-opt.png"
                  alt="VTSE"
                  className="w-full h-full object-contain"
                />
              </div>
            </motion.div>

            {/* Company name */}
            <motion.div
              initial={{ y: 10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="mt-10 text-center"
            >
              <div className="text-2xl sm:text-3xl font-bold text-white tracking-tight">VTSE</div>
              <p className="text-teal-200 text-xs sm:text-sm mt-1 tracking-wide">
                Vishvakarma Techno Steel Equipments
              </p>
            </motion.div>

            {/* Loading dots */}
            <motion.div
              initial={{ opacity: 1 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="flex gap-1.5 mt-6"
            >
              {[0, 1, 2].map((i) => (
                <motion.span
                  key={i}
                  animate={{ scale: [1, 1.5, 1], opacity: [0.3, 1, 0.3] }}
                  transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
                  className="w-2 h-2 rounded-full bg-amber-400"
                />
              ))}
            </motion.div>

            {/* Progress % + tagline */}
            <motion.p
              initial={{ opacity: 1 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
              className="text-amber-300/80 text-xs mt-4 tracking-widest uppercase font-mono"
            >
              {progress}% • Crafting Steel, Building Trust
            </motion.p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
