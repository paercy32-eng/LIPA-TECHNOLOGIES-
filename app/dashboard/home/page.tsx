"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
const supabase = createClient(supabaseUrl, supabaseKey);

const ACCENT = "#E8B4A8";

const HERO_IMG =
  "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?q=80&w=1200&auto=format&fit=crop";

const CARD_IMGS = [
  "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?q=80&w=600&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1515347619252-60a4bf4fff4f?q=80&w=600&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1535043934128-cf0b28d52f95?q=80&w=600&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1596704017254-9b121068fb31?q=80&w=600&auto=format&fit=crop",
];

export default function HomePage() {
  const router = useRouter();
  const [userId, setUserId] = useState("");
  const [balance, setBalance] = useState(0);
  const [todayIncome, setTodayIncome] = useState(0);
  const [cumulativeIncome, setCumulativeIncome] = useState(0);
  const [totalWithdrawals, setTotalWithdrawals] = useState(0);
  const [latestWithdrawal, setLatestWithdrawal] = useState<any>(null);
  const [phoneMask, setPhoneMask] = useState("256****0000");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchHomeData = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push("/");
        return;
      }
      setUserId(user.id);

      if (user.email) {
        const raw = user.email.split("@")[0].replace(/\D/g, "");
        const p = raw.startsWith("256") ? raw : `256${raw}`;
        if (p.length >= 6) {
          setPhoneMask(`${p.slice(0, 3)}****${p.slice(-4)}`);
        }
      }

      const { data: bal } = await supabase
        .from("balances")
        .select("available")
        .eq("user_id", user.id)
        .single();
      if (bal) setBalance(Number(bal.available || 0));

      const { data: txs } = await supabase
        .from("transactions")
        .select("amount, type, status, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (txs) {
        const incomeTypes = ["DAILY_EARNING", "COMMISSION", "REWARD", "GIFT"];

        const totalInc = txs
          .filter((t) => incomeTypes.includes(t.type))
          .reduce((sum, t) => sum + Number(t.amount || 0), 0);
        setCumulativeIncome(totalInc);

        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);
        const todayInc = txs
          .filter(
            (t) =>
              incomeTypes.includes(t.type) &&
              new Date(t.created_at).getTime() >= startOfDay.getTime()
          )
          .reduce((sum, t) => sum + Number(t.amount || 0), 0);
        setTodayIncome(todayInc);

        const withdrawals = txs.filter((t) => t.type === "WITHDRAWAL");
        const totalW =
          withdrawals.reduce((sum, t) => sum + Number(t.amount || 0), 0) || 0;
        setTotalWithdrawals(totalW);

        if (withdrawals.length > 0) {
          setLatestWithdrawal(withdrawals[0]);
        }
      }

      setIsLoading(false);
    };

    fetchHomeData();
  }, [router]);

  const actionCard =
    "flex flex-col items-center justify-center gap-2 py-4 rounded-2xl bg-[#120b0e] border border-[#E8B4A8]/25 hover:border-[#E8B4A8]/50 transition-colors";

  const statCard = (title: string, value: string, img: string) => (
    <div className="relative h-28 rounded-2xl overflow-hidden border border-[#E8B4A8]/25">
      <img src={img} alt={title} className="absolute inset-0 w-full h-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/50 to-black/25" />
      <div className="relative z-10 h-full flex flex-col justify-end p-3.5">
        <p className="text-[#E8B4A8] text-[10px] font-bold tracking-wider uppercase">
          {title}
        </p>
        <p className="text-white text-lg font-black leading-tight mt-0.5">
          {value}
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0d0709] text-white pb-28">
      {/* Hero Image */}
      <div className="relative w-full h-52 overflow-hidden">
        <img
          src={HERO_IMG}
          alt="Sole Royale Heels"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-[#0d0709]" />
      </div>

      <div className="px-4 -mt-4 relative z-10">
        {/* 4 Action Buttons */}
        <div className="grid grid-cols-4 gap-2.5 mb-4">
          <button onClick={() => router.push("/dashboard/profile")} className={actionCard}>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke={ACCENT} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="5" width="20" height="14" rx="2" />
              <line x1="2" y1="10" x2="22" y2="10" />
            </svg>
            <span className="text-xs font-semibold text-white">Recharge</span>
          </button>

          <button onClick={() => router.push("/dashboard/profile")} className={actionCard}>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke={ACCENT} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 4h16v5H4z" />
              <path d="M6 9v10h12V9" />
              <path d="M12 12v4" />
              <path d="M10 14h4" />
            </svg>
            <span className="text-xs font-semibold text-white">Withdrawal</span>
          </button>

          <button onClick={() => alert("Daily check-in coming soon")} className={actionCard}>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke={ACCENT} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="13" r="7" />
              <path d="M12 9v4l2.5 2" />
              <path d="M5 3L2 6" />
              <path d="M19 3l3 3" />
            </svg>
            <span className="text-xs font-semibold text-white">Check-in</span>
          </button>

          <a href="https://t.me/Camara0899" target="_blank" rel="noopener noreferrer" className={actionCard}>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke={ACCENT} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
            </svg>
            <span className="text-xs font-semibold text-white">Contact Us</span>
          </a>
        </div>

        {/* Withdrawal Ticker */}
        <div className="flex items-center justify-between rounded-2xl bg-[#171013] border border-[#E8B4A8]/25 px-4 py-3 mb-5 overflow-hidden">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-6 h-6 rounded-full bg-[#E8B4A8]/20 flex items-center justify-center shrink-0">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={ACCENT} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="9" />
                <polyline points="12 7 12 12 15 14" />
              </svg>
            </div>
            <p className="text-xs text-white/75 truncate">
              <span className="text-[#E8B4A8] font-bold">
                {latestWithdrawal ? "Withdrawal" : "Withdrawals"}
              </span>{" "}
              UGX{" "}
              {latestWithdrawal
                ? Number(latestWithdrawal.amount).toLocaleString()
                : "0"}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0 ml-2">
            <span className="text-xs text-white/60">{phoneMask}</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={ACCENT} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
          </div>
        </div>

        {/* 2x2 Stat Grid */}
        <div className="grid grid-cols-2 gap-3">
          {statCard(
            "ACCOUNT BALANCE",
            `UGX ${balance.toLocaleString()}`,
            CARD_IMGS[0]
          )}
          {statCard(
            "TODAY'S INCOME",
            `UGX ${todayIncome.toLocaleString()}`,
            CARD_IMGS[1]
          )}
          {statCard(
            "CUMULATIVE INCOME",
            `UGX ${cumulativeIncome.toLocaleString()}`,
            CARD_IMGS[2]
          )}
          {statCard(
            "TOTAL WITHDRAWALS",
            `UGX ${totalWithdrawals.toLocaleString()}`,
            CARD_IMGS[3]
          )}
        </div>

        {isLoading && (
          <p className="text-center text-white/40 text-xs mt-4">Updating...</p>
        )}
      </div>
    </div>
  );
}