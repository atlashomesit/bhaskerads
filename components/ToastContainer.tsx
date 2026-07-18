"use client";

import React from "react";
import { useApp } from "../context/AppContext";
import { AnimatePresence, motion } from "framer-motion";
import { X, CheckCircle, AlertCircle, Info } from "lucide-react";

export default function ToastContainer() {
  const { toasts, removeToast } = useApp();

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] flex flex-col gap-2 w-full max-w-sm px-4 pointer-events-none md:left-auto md:right-4 md:translate-x-0">
      <AnimatePresence>
        {toasts.map((toast) => {
          const isSuccess = toast.type === "success";
          const isError   = toast.type === "error";
          const isInfo    = toast.type === "info";

          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -16, scale: 0.95 }}
              animate={{ opacity: 1, y: 0,   scale: 1     }}
              exit={{    opacity: 0, scale: 0.95, transition: { duration: 0.15 } }}
              className="pointer-events-auto flex items-center justify-between w-full p-4 rounded-xl shadow-xl border glass backdrop-blur-xl"
              style={{
                borderColor: isSuccess
                  ? "rgba(16,185,129,0.35)"
                  : isError
                  ? "rgba(239,68,68,0.35)"
                  : "rgba(37,99,235,0.35)",
              }}
            >
              <div className="flex items-center gap-3 flex-1 min-w-0">
                {isSuccess && <CheckCircle className="w-5 h-5 text-emerald-500 shrink-0" />}
                {isError   && <AlertCircle className="w-5 h-5 text-red-500 shrink-0"     />}
                {isInfo    && <Info        className="w-5 h-5 text-blue-500 shrink-0"    />}
                <p className="text-sm font-semibold text-slate-800 dark:text-white leading-tight truncate">
                  {toast.message}
                </p>
              </div>
              <button
                onClick={() => removeToast(toast.id)}
                className="ml-3 p-1 rounded-full text-slate-400 hover:bg-black/5 dark:hover:bg-white/5 transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
