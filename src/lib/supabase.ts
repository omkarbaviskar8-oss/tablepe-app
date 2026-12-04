import { createClient } from "@supabase/supabase-js";

const rawUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
const url = rawUrl.startsWith("http") ? rawUrl : "https://nsfagprxhroqyrnndrxx.supabase.co";
const key = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "").trim() || "placeholder-anon-key";

export const supabase = createClient(url, key);

export const THEME_GRADIENTS: Record<string, string> = {
  emerald: "from-emerald-900 to-emerald-800",
  indigo: "from-indigo-900 to-purple-900",
  amber: "from-amber-800 to-orange-800",
  rose: "from-rose-900 to-red-800",
  slate: "from-slate-900 to-slate-800",
};

export const PLAN_LIMITS = {
  silver: { label: "Silver", maxMobiles: 1, hasScreen: false, historyDays: 1 },
  gold: { label: "Gold", maxMobiles: 2, hasScreen: false, historyDays: 1 },
  diamond: { label: "Diamond", maxMobiles: 2, hasScreen: true, historyDays: 30 },
};
