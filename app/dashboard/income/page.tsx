"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
const supabase = createClient(supabaseUrl, supabaseKey);

const BTN_GRAD =
  "bg-gradient-to-br from-[#f6d9cb] via-[#dfa593] to-[#bd7f6f] text-[#1a0c10] shadow-[0_6px_20px_rgba(189,127,111,0.35)]";

const FALLBACK_BANNER_1 =
  "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?q=80&w=800&auto=format&fit=crop";
const FALLBACK_BANNER_2 =
  "https://images.unsplash.com/photo-1515347619252-60a4bf4fff4f?q=80&w=800&auto=format&fit=crop";

export default function ProductsPage() {
  const [perfumes, setPerfumes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [userId, setUserId] = useState("");
  const [myProductsCount, setMyProductsCount] = useState(0);
  const [cumulativeIncome, setCumulativeIncome] = useState(0);
  const [userPerfumes, setUserPerfumes] = useState<any[]>([]);
  const [purchasingId, setPurchasingId] = useState<string | null>(null);
  const [message, setMessage] = useState({ text: "", isError: false });
  const [showMyProducts, setShowMyProducts] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) setUserId(user.id);

      const { data: perfumesData, error: perfumesErr } = await supabase
        .from("perfumes")
        .select("*")
        .order("price", { ascending: true });

      if (perfumesErr) throw perfumesErr;
      setPerfumes(perfumesData || []);

      if (user) {
        const { data: up } = await supabase
          .from("user_perfumes")
          .select("*")
          .eq("user_id", user.id);

        setUserPerfumes(up || []);
        setMyProductsCount(up?.length || 0);

        const { data: txs } = await supabase
          .from("transactions")
          .select("amount, type")
          .eq("user_id", user.id);

        const incomeTypes = ["DAILY_EARNING", "COMMISSION", "REWARD", "GIFT"];
        const totalIncome = (txs || [])
          .filter((t: any) => incomeTypes.includes(t.type))
          .reduce((sum: number, t: any) => sum + Number(t.amount || 0), 0);
        setCumulativeIncome(totalIncome);
      }
      setError("");
    } catch (e: any) {
      setError(e.message || "Failed to load products");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handlePurchase = async (perfume: any) => {
    if (!userId) {
      setMessage({ text: "Please log in first", isError: true });
      return;
    }
    setPurchasingId(perfume.id);
    setMessage({ text: "", isError: false });

    try {
      const { data: bal, error: balErr } = await supabase
        .from("balances")
        .select("available")
        .eq("user_id", userId)
        .single();

      const available = Number(bal?.available || 0);
      if (balErr || !bal) throw new Error("Could not load balance");

      const price = Number(perfume.price);
      if (available < price)
        throw new Error("Insufficient balance. Please recharge first.");

      const newBalance = available - price;
      const { error: updErr } = await supabase
        .from("balances")
        .update({ available: newBalance })
        .eq("user_id", userId);
      if (updErr) throw updErr;

      const { error: upErr } = await supabase.from("user_perfumes").insert({
        user_id: userId,
        perfume_name: perfume.name,
        price_paid: price,
        daily_income: Number(perfume.daily),
        cycle_days: Number(perfume.cycle),
        status: "ACTIVE",
        days_paid: 0,
        plan_type: perfume.plan_type || "daily",
        is_granted: false,
      });
      if (upErr) throw upErr;

      const { error: txErr } = await supabase.from("transactions").insert({
        user_id: userId,
        type: "PURCHASE",
        amount: price,
        status: "COMPLETED",
      });
      if (txErr) throw txErr;

      await loadData();
      alert(`You purchased ${perfume.name}!`);
    } catch (e: any) {
      setMessage({ text: e.message || "Purchase failed", isError: true });
    } finally {
      setPurchasingId(null);
    }
  };

  const purchasedDetails = userPerfumes.map((up: any) => ({
    ...up,
    perfume: {
      name: up.perfume_name,
      price: up.price_paid,
      image:
        perfumes.find((p) => p.name === up.perfume_name)?.image ||
        FALLBACK_BANNER_1,
    },
  }));

  return (
    <div className="min-h-screen bg-[#0d0709] text-white px-4 pt-6 pb-28">
      {/* MY PRODUCTS banner */}
      <button
        onClick={() => setShowMyProducts(true)}
        className="relative w-full h-24 rounded-2xl overflow-hidden border border-[#E8B4A8]/30 mb-3 text-left"
      >
        <img
          src={perfumes[0]?.image || FALLBACK_BANNER_1}
          alt="My products"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-black/55" />
        <div className="relative z-10 h-full flex items-center justify-between px-5">
          <div>
            <p className="text-[#E8B4A8] text-[11px] font-bold tracking-[0.2em]">
              MY PRODUCTS
            </p>
            <p className="text-white text-2xl font-black mt-0.5">
              {myProductsCount}
            </p>
          </div>
          <span className="text-white/70 text-2xl">›</span>
        </div>
      </button>

      {/* CUMULATIVE INCOME banner */}
      <div className="relative w-full h-24 rounded-2xl overflow-hidden border border-[#E8B4A8]/30 mb-6">
        <img
          src={perfumes[1]?.image || FALLBACK_BANNER_2}
          alt="Cumulative income"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-black/55" />
        <div className="relative z-10 h-full flex items-center justify-between px-5">
          <div>
            <p className="text-[#E8B4A8] text-[11px] font-bold tracking-[0.2em]">
              CUMULATIVE INCOME
            </p>
            <p className="text-white text-2xl font-black mt-0.5">
              UGX {cumulativeIncome.toLocaleString()}
            </p>
          </div>
          <span className="text-white/70 text-2xl">›</span>
        </div>
      </div>

      {message.text && (
        <div
          className={`text-center p-3 mb-4 rounded-xl text-sm font-medium border ${
            message.isError
              ? "bg-red-500/15 text-red-300 border-red-400/30"
              : "bg-emerald-500/15 text-emerald-300 border-emerald-400/30"
          }`}
        >
          {message.text}
        </div>
      )}

      {loading ? (
        <div className="text-center text-[#E8B4A8] mt-10 font-bold">
          Loading products...
        </div>
      ) : error ? (
        <div className="bg-red-500/15 border border-red-400/30 text-red-300 p-5 rounded-2xl text-sm font-bold text-center">
          Could not load products: {error}
        </div>
      ) : perfumes.length === 0 ? (
        <div className="text-center text-white/50 mt-10">
          No products available yet.
        </div>
      ) : (
        <div className="space-y-4">
          {perfumes.map((perfume) => (
            <div
              key={perfume.id}
              className="rounded-2xl border border-[#E8B4A8]/20 bg-[#120b0e] p-4 flex gap-4"
            >
              <img
                src={perfume.image}
                alt={perfume.name}
                className="w-24 h-28 object-cover rounded-xl border border-[#E8B4A8]/15 bg-black/40 shrink-0"
              />

              <div className="flex-1 min-w-0">
                <h3 className="text-white text-xl font-black leading-tight mb-2">
                  {perfume.name}
                </h3>

                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-white/55">Price</span>
                    <span className="text-white font-bold">
                      UGX {Number(perfume.price).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white/55">Daily return</span>
                    <span className="text-white font-bold">
                      UGX {Number(perfume.daily).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white/55">Cycle</span>
                    <span className="text-white font-bold">
                      {perfume.cycle} days
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white/55">Total revenue</span>
                    <span className="text-white font-bold">
                      UGX {Number(perfume.total).toLocaleString()}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => handlePurchase(perfume)}
                  disabled={purchasingId === perfume.id}
                  className={`w-full h-11 rounded-xl font-bold mt-3 ${BTN_GRAD} ${
                    purchasingId === perfume.id ? "opacity-60" : ""
                  }`}
                >
                  {purchasingId === perfume.id ? "Processing..." : "Purchase"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MY PRODUCTS MODAL */}
      {showMyProducts && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#171013] border border-[#E8B4A8]/25 w-full max-w-md rounded-3xl p-6 shadow-2xl max-h-[80vh] flex flex-col">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-white">My Products</h3>
              <button
                onClick={() => setShowMyProducts(false)}
                className="text-white/50 hover:text-white text-lg"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3">
              {purchasedDetails.length === 0 ? (
                <p className="text-center text-white/50 mt-10 text-sm">
                  You haven't purchased any products yet.
                </p>
              ) : (
                purchasedDetails.map((item: any, idx: number) => (
                  <div
                    key={item.id || idx}
                    className="flex items-center gap-3 bg-white/5 border border-white/10 p-3 rounded-2xl"
                  >
                    <img
                      src={item.perfume.image}
                      alt={item.perfume.name}
                      className="w-12 h-12 rounded-lg object-cover"
                    />
                    <div>
                      <p className="text-white font-bold text-sm">
                        {item.perfume.name}
                      </p>
                      <p className="text-[11px] text-white/50">
                        UGX {Number(item.perfume.price).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}