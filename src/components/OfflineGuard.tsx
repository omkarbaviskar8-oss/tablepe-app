"use client";

import { useEffect, useState } from "react";

export default function OfflineGuard() {
  const [isOffline, setIsOffline] = useState(false);
  const [retryMsg, setRetryMsg] = useState("");

  useEffect(() => {
    // Register service worker so offline.html & offline-table.jpg are precached for offline launches
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const updateStatus = () => {
      const offline = !navigator.onLine;
      setIsOffline(offline);
      if (!offline) setRetryMsg("");
    };

    updateStatus();
    window.addEventListener("offline", updateStatus);
    window.addEventListener("online", updateStatus);

    return () => {
      window.removeEventListener("offline", updateStatus);
      window.removeEventListener("online", updateStatus);
    };
  }, []);

  if (!isOffline) return null;

  const handleRetry = () => {
    if (navigator.onLine) {
      setIsOffline(false);
      window.location.reload();
    } else {
      setRetryMsg("अजूनही इंटरनेट बंद आहे. कृपया WiFi किंवा Mobile Data सुरू करा.");
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-5 bg-gradient-to-b from-indigo-950 via-slate-950 to-slate-950 text-white">
      <div className="w-full max-w-sm rounded-3xl bg-slate-900/90 border border-slate-700/60 p-6 text-center shadow-2xl space-y-4">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-extrabold text-slate-200">
          <img src="/logo.jpg" alt="TablePe" className="w-5 h-5 rounded-md object-cover" />
          <span>TablePe</span>
        </div>

        <div className="w-56 h-56 mx-auto rounded-3xl overflow-hidden border-2 border-red-400/40 shadow-xl shadow-red-500/15 bg-slate-900">
          <img src="/offline-table.jpg" alt="You're Offline" className="w-full h-full object-cover" />
        </div>

        <div className="space-y-1.5">
          <h1 className="text-2xl font-black tracking-tight text-white">You&apos;re Offline</h1>
          <p className="text-sm font-bold text-slate-200">इंटरनेट कनेक्शन बंद आहे!</p>
          <p className="text-xs text-slate-400">
            कृपया तुमचे WiFi किंवा Mobile Data सुरू करा आणि पुन्हा प्रयत्न करा.
          </p>
        </div>

        <button
          onClick={handleRetry}
          className="w-full py-3.5 px-4 rounded-2xl font-extrabold text-base text-white bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 shadow-lg active:scale-95 transition-transform"
        >
          🔄 पुन्हा प्रयत्न करा
        </button>

        {retryMsg && <p className="text-xs font-semibold text-red-300">{retryMsg}</p>}
      </div>
    </div>
  );
}
