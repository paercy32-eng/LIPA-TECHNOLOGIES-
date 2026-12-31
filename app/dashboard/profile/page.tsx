"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
const supabase = createClient(supabaseUrl, supabaseKey);

const ACCENT = "#E8B4A8";
const BTN_GRAD =
  "bg-gradient-to-br from-[#f6d9cb] via-[#dfa593] to-[#bd7f6f] text-[#1a0c10] shadow-[0_6px_20px_rgba(189,127,111,0.35)]";

export default function ProfilePage() {
  const router = useRouter();
  const [userPhone, setUserPhone] = useState("Loading...");
  const [userId, setUserId] = useState("");
  const [balance, setBalance] = useState("0");
  const [fullName, setFullName] = useState("");
  const [boundNumber, setBoundNumber] = useState("");
  const [displayName, setDisplayName] = useState("");

  // Modals State
  const [isDepositOpen, setIsDepositOpen] = useState(false);
  const [depositAmount, setDepositAmount] = useState("");
  const [depositPhone, setDepositPhone] = useState("");
  const [isDepositing, setIsDepositing] = useState(false);
  const [depositStatus, setDepositStatus] = useState("");

  const [isWithdrawOpen, setIsWithdrawOpen] = useState(false);
  const [isBindOpen, setIsBindOpen] = useState(false);
  const [isPasswordOpen, setIsPasswordOpen] = useState(false);

  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [bindName, setBindName] = useState("");
  const [bindPhone, setBindPhone] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const [isProcessing, setIsProcessing] = useState(false);
  const [message, setMessage] = useState({ text: "", isError: false });

  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user && user.email) {
        const rawPhone = user.email.split("@")[0];
        const phone = rawPhone.startsWith("256") ? rawPhone.substring(3) : rawPhone;

        setUserPhone(phone);
        setDepositPhone(phone);
        setUserId(user.id);

        const { data: profile } = await supabase
          .from("profiles")
          .select("display_name, full_name, bound_number")
          .eq("id", user.id)
          .single();
        if (profile) {
          setDisplayName(profile.display_name || `user ${phone.slice(-4)}`);
          setFullName(profile.full_name || "");
          setBoundNumber(profile.bound_number || "");
          setBindName(profile.full_name || "");
          setBindPhone(profile.bound_number || "");
        }

        const { data: bal } = await supabase
          .from("balances")
          .select("available")
          .eq("user_id", user.id)
          .single();
        if (bal) setBalance(bal.available.toString());
      } else {
        router.push("/");
      }
    };
    getUser();

    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    };
  }, [router]);

  const handleDeposit = async () => {
    const amount = Number(depositAmount);
    if (amount < 500) return setMessage({ text: "Minimum deposit is 500 UGX", isError: true });
    if (!depositPhone || depositPhone.length < 9)
      return setMessage({ text: "Please enter a valid phone number", isError: true });

    setIsDepositing(true);
    setMessage({ text: "", isError: false });
    setDepositStatus("Initiating payment...");

    try {
      const response = await fetch("/api/deposit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount, phone: depositPhone, userId }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      setDepositStatus("Check your phone and enter PIN...");

      pollIntervalRef.current = setInterval(async () => {
        const statusRes = await fetch(`/api/deposit/status?reference=${data.reference}`);
        const statusData = await statusRes.json();

        if (statusData.status === "COMPLETED") {
          if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
          setDepositStatus("Success! Balance credited.");
          setTimeout(() => {
            setIsDepositOpen(false);
            setIsDepositing(false);
            setDepositAmount("");
            window.location.reload();
          }, 1500);
        } else if (statusData.status === "failed" || statusData.status === "FAILED") {
          if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
          setDepositStatus("Payment failed or cancelled.");
          setIsDepositing(false);
        }
      }, 3000);
    } catch (error: any) {
      setMessage({ text: error.message, isError: true });
      setIsDepositing(false);
      setDepositStatus("");
    }
  };

  const handleBindSubmit = async () => {
    if (!bindName || !bindPhone) return setMessage({ text: "Please fill all fields", isError: true });
    if (bindPhone.length < 9) return setMessage({ text: "Invalid phone number", isError: true });

    setIsProcessing(true);
    const { error } = await supabase
      .from("profiles")
      .update({ full_name: bindName, bound_number: bindPhone })
      .eq("id", userId);
    setIsProcessing(false);

    if (error) setMessage({ text: error.message, isError: true });
    else {
      setFullName(bindName);
      setBoundNumber(bindPhone);
      setIsBindOpen(false);
      alert("Account bound successfully!");
    }
  };

  const handleWithdrawSubmit = async () => {
    if (!boundNumber) {
      setIsWithdrawOpen(false);
      return alert("You must bind an account before withdrawing.");
    }

    const amount = Number(withdrawAmount);
    if (amount < 5000) return setMessage({ text: "Minimum withdrawal is 5,000 UGX", isError: true });
    if (amount > Number(balance)) return setMessage({ text: "Insufficient balance", isError: true });

    setIsProcessing(true);
    setMessage({ text: "", isError: false });

    try {
      const { count: activeInv } = await supabase
        .from("investments")
        .select("*", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("status", "ACTIVE");
      if (activeInv === 0) {
        setIsProcessing(false);
        return setMessage({ text: "You must have an active VIP to withdraw.", isError: true });
      }

      const now = new Date();
      const eatTime = new Intl.DateTimeFormat("en-US", {
        timeZone: "Africa/Kampala",
        hour: "numeric",
        hour12: false,
      }).format(now);
      const currentHour = parseInt(eatTime);
      if (currentHour < 9 || currentHour >= 18) {
        setIsProcessing(false);
        return setMessage({ text: "Withdrawals allowed between 9:00 AM and 6:00 PM.", isError: true });
      }

      const newBalance = Number(balance) - amount;
      await supabase.from("balances").update({ available: newBalance }).eq("user_id", userId);
      await supabase
        .from("transactions")
        .insert({ user_id: userId, type: "WITHDRAWAL", amount: amount, status: "PENDING" });

      setBalance(newBalance.toString());
      setIsWithdrawOpen(false);
      setWithdrawAmount("");
      alert(
        `Withdrawal submitted! You will receive UGX ${(amount * 0.85).toLocaleString()} to ${boundNumber}.`
      );
    } catch (error: any) {
      setMessage({ text: error.message, isError: true });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleChangePassword = async () => {
    if (newPassword.length < 6)
      return setMessage({ text: "Password must be at least 6 characters", isError: true });
    setIsProcessing(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setIsProcessing(false);
    if (error) setMessage({ text: error.message, isError: true });
    else {
      setIsPasswordOpen(false);
      setNewPassword("");
      alert("Password changed successfully!");
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/");
  };

  const iconBox =
    "w-16 h-16 rounded-2xl bg-[#171013] border border-[#E8B4A8]/25 flex items-center justify-center";

  return (
    <div className="min-h-screen bg-[#0d0709] text-white px-4 pt-6 pb-28">
      {/* Top phone header */}
      <div className="flex items-center gap-3 mb-5">
        <div className={`w-14 h-14 rounded-full flex items-center justify-center ${BTN_GRAD}`}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#1a0c10" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="9" />
            <polyline points="12 7 12 12 15.5 14" />
          </svg>
        </div>
        <h1 className="text-2xl font-black tracking-tight text-white">+256{userPhone}</h1>
      </div>

      {/* Balance card */}
      <div className="rounded-2xl border border-[#E8B4A8]/35 bg-gradient-to-br from-[#241317] to-[#150c0f] p-5 mb-5">
        <p className="text-[11px] font-bold tracking-[0.2em] text-white/50 uppercase mb-2">
          MY BALANCE
        </p>
        <h2 className="text-4xl font-black text-white tracking-tight">
          UGX {Number(balance).toLocaleString()}
        </h2>
      </div>

      {/* 4 action icons */}
      <div className="grid grid-cols-4 gap-3 mb-5">
        <button
          onClick={() => {
            setIsDepositOpen(true);
            setMessage({ text: "", isError: false });
            setDepositStatus("");
          }}
          className="flex flex-col items-center gap-2"
        >
          <div className={iconBox}>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke={ACCENT} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="5" width="20" height="14" rx="2" />
              <line x1="2" y1="10" x2="22" y2="10" />
            </svg>
          </div>
          <span className="text-[12px] text-white/70 font-medium">Recharge</span>
        </button>

        <button
          onClick={() => {
            setIsWithdrawOpen(true);
            setMessage({ text: "", isError: false });
          }}
          className="flex flex-col items-center gap-2"
        >
          <div className={iconBox}>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke={ACCENT} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 4h16v5H4z" />
              <path d="M6 9v10h12V9" />
              <path d="M12 12v4" />
              <path d="M10 14h4" />
            </svg>
          </div>
          <span className="text-[12px] text-white/70 font-medium">Withdrawal</span>
        </button>

        <button
          onClick={() => alert("Daily check-in coming soon")}
          className="flex flex-col items-center gap-2"
        >
          <div className={iconBox}>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke={ACCENT} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="13" r="7" />
              <path d="M12 9v4l2.5 2" />
              <path d="M5 3L2 6" />
              <path d="M19 3l3 3" />
            </svg>
          </div>
          <span className="text-[12px] text-white/70 font-medium">Check-in</span>
        </button>

        <a
          href="https://t.me/Camara0899"
          target="_blank"
          rel="noopener noreferrer"
          className="flex flex-col items-center gap-2"
        >
          <div className={iconBox}>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke={ACCENT} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
            </svg>
          </div>
          <span className="text-[12px] text-white/70 font-medium">Contact Us</span>
        </a>
      </div>

      {/* Task Center banner */}
      <Link
        href="/dashboard/team"
        className="flex items-center justify-between rounded-2xl border border-[#E8B4A8]/35 bg-gradient-to-br from-[#241317] to-[#150c0f] p-4 mb-6"
      >
        <div>
          <p className="text-[#EDC9B9] text-lg font-bold">Task Center</p>
          <p className="text-white/55 text-sm">Claim your referral rewards</p>
        </div>
        <span className="text-[#E8B4A8] text-2xl">›</span>
      </Link>

      {/* 3x2 grid */}
      <div className="grid grid-cols-3 gap-y-6 gap-x-3 mb-8 text-center">
        <button onClick={() => alert("About Sole Royale")} className="flex flex-col items-center gap-2">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke={ACCENT} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="4" y="3" width="16" height="18" rx="2" />
            <line x1="12" y1="3" x2="12" y2="21" />
          </svg>
          <span className="text-[13px] font-semibold text-white">About Us</span>
        </button>

        <a
          href="https://t.me/Camara0899"
          target="_blank"
          rel="noopener noreferrer"
          className="flex flex-col items-center gap-2"
        >
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke={ACCENT} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            <polyline points="9 10 11 12 9 14" />
          </svg>
          <span className="text-[13px] font-semibold text-white">Customer Care</span>
        </a>

        <Link href="/dashboard/history" className="flex flex-col items-center gap-2">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke={ACCENT} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="4" y="3" width="16" height="18" rx="2" />
            <line x1="8" y1="8" x2="16" y2="8" />
            <line x1="8" y1="12" x2="16" y2="12" />
            <line x1="8" y1="16" x2="13" y2="16" />
          </svg>
          <span className="text-[13px] font-semibold text-white">Records</span>
        </Link>

        <button
          onClick={() => {
            setIsBindOpen(true);
            setMessage({ text: "", isError: false });
          }}
          className="flex flex-col items-center gap-2"
        >
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke={ACCENT} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="5" width="20" height="14" rx="2" />
            <line x1="2" y1="10" x2="22" y2="10" />
          </svg>
          <span className="text-[13px] font-semibold text-white">Bind Bank Card</span>
        </button>

        <button
          onClick={() => {
            setIsPasswordOpen(true);
            setMessage({ text: "", isError: false });
          }}
          className="flex flex-col items-center gap-2"
        >
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke={ACCENT} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="5" y="11" width="14" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
          </svg>
          <span className="text-[13px] font-semibold text-white">Change Password</span>
        </button>

        <button
          onClick={() => alert("Redeem Gift Code coming soon")}
          className="flex flex-col items-center gap-2"
        >
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke={ACCENT} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="8" width="18" height="4" rx="1" />
            <path d="M5 12v8h14v-8" />
            <path d="M12 8v12" />
            <path d="M12 8c-2-3-5-3-5-1s3 1 5 1z" />
            <path d="M12 8c2-3 5-3 5-1s-3 1-5 1z" />
          </svg>
          <span className="text-[13px] font-semibold text-white leading-tight">Redeem Gift Code</span>
        </button>
      </div>

      {/* Install App */}
      <button
        onClick={() => alert("Use your browser menu → Add to Home Screen / Install App")}
        className="flex items-center gap-4 mb-6 text-white"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={ACCENT} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3v12" />
          <polyline points="7 10 12 15 17 10" />
          <line x1="4" y1="20" x2="20" y2="20" />
        </svg>
        <span className="text-lg font-semibold">Install App</span>
      </button>

      {/* Logout */}
      <button onClick={handleLogout} className="flex items-center gap-4 text-[#f472b6]">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <polyline points="16 17 21 12 16 7" />
          <line x1="21" y1="12" x2="9" y2="12" />
        </svg>
        <span className="text-lg font-bold">Logout</span>
      </button>

      {/* --- MODALS (dark theme) --- */}
      {isDepositOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#171013] border border-[#E8B4A8]/25 w-full max-w-sm rounded-3xl p-6 shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-white">Recharge Funds</h3>
              <button onClick={() => setIsDepositOpen(false)} className="text-white/50 hover:text-white">✕</button>
            </div>

            {message.text && (
              <div className={`text-center p-3 mb-4 rounded-xl text-sm font-medium border ${message.isError ? "bg-red-500/15 text-red-300 border-red-400/30" : "bg-emerald-500/15 text-emerald-300 border-emerald-400/30"}`}>
                {message.text}
              </div>
            )}

            {depositStatus ? (
              <div className="text-center py-8">
                <div className="w-16 h-16 border-4 border-[#E8B4A8] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                <p className="font-bold text-white">{depositStatus}</p>
                <p className="text-xs text-white/50 mt-2">Do not close this window.</p>
              </div>
            ) : (
              <>
                <label className="block text-[10px] font-bold tracking-widest text-white/50 uppercase mb-1">Amount (UGX)</label>
                <input type="number" placeholder="Minimum 500" value={depositAmount} onChange={(e) => setDepositAmount(e.target.value)} className="w-full px-4 py-3 bg-white/5 border border-white/15 rounded-xl text-white font-bold text-lg mb-4 focus:outline-none focus:border-[#E8B4A8]" />

                <label className="block text-[10px] font-bold tracking-widest text-white/50 uppercase mb-1">Phone Number to Pay From</label>
                <input type="tel" placeholder="e.g. 0700123456" value={depositPhone} onChange={(e) => setDepositPhone(e.target.value)} className="w-full px-4 py-3 bg-white/5 border border-white/15 rounded-xl text-white font-bold text-lg mb-6 focus:outline-none focus:border-[#E8B4A8]" />

                <button onClick={handleDeposit} disabled={isDepositing} className={`w-full font-bold py-4 rounded-xl ${BTN_GRAD}`}>
                  {isDepositing ? "Processing..." : "Confirm Recharge"}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {isBindOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#171013] border border-[#E8B4A8]/25 w-full max-w-sm rounded-3xl p-6 shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-white">Bind Account</h3>
              <button onClick={() => setIsBindOpen(false)} className="text-white/50 hover:text-white">✕</button>
            </div>
            {message.text && (
              <div className="text-center p-3 mb-4 rounded-xl text-sm font-medium border bg-red-500/15 text-red-300 border-red-400/30">
                {message.text}
              </div>
            )}
            <input type="text" placeholder="Full Names (as on Mobile Money)" value={bindName} onChange={(e) => setBindName(e.target.value)} className="w-full px-4 py-3 bg-white/5 border border-white/15 rounded-xl text-white mb-4" />
            <input type="tel" placeholder="Mobile Money Number" value={bindPhone} onChange={(e) => setBindPhone(e.target.value)} className="w-full px-4 py-3 bg-white/5 border border-white/15 rounded-xl text-white mb-6" />
            <button onClick={handleBindSubmit} disabled={isProcessing} className={`w-full font-bold py-4 rounded-xl ${BTN_GRAD}`}>
              Save Account
            </button>
          </div>
        </div>
      )}

      {isWithdrawOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#171013] border border-[#E8B4A8]/25 w-full max-w-sm rounded-3xl p-6 shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-white">Withdraw Funds</h3>
              <button onClick={() => setIsWithdrawOpen(false)} className="text-white/50 hover:text-white">✕</button>
            </div>

            {message.text && (
              <div className="text-center p-3 mb-4 rounded-xl text-sm font-medium border bg-red-500/15 text-red-300 border-red-400/30">
                {message.text}
              </div>
            )}

            {!boundNumber ? (
              <div className="text-center py-6">
                <p className="text-white/60 text-sm mb-4">You must bind an account before you can withdraw.</p>
                <button onClick={() => { setIsWithdrawOpen(false); setIsBindOpen(true); }} className={`font-bold py-3 px-6 rounded-xl ${BTN_GRAD}`}>
                  Bind Account Now
                </button>
              </div>
            ) : (
              <>
                <div className="bg-white/5 border border-white/10 p-3 rounded-xl mb-4">
                  <p className="text-xs text-white/75">
                    Withdrawing to: <b>{fullName}</b> ({boundNumber}). A fee of <b>15%</b> applies.
                  </p>
                </div>
                <label className="block text-[10px] font-bold tracking-widest text-white/50 uppercase mb-1">Amount (UGX)</label>
                <input type="number" placeholder="Minimum 5,000" value={withdrawAmount} onChange={(e) => setWithdrawAmount(e.target.value)} className="w-full px-4 py-3 bg-white/5 border border-white/15 rounded-xl text-white font-bold text-lg mb-2" />
                <div className="flex justify-between items-center mb-6 px-1">
                  <p className="text-xs text-white/50">Available: UGX {Number(balance).toLocaleString()}</p>
                  {withdrawAmount && (
                    <p className="text-xs text-emerald-300 font-bold">
                      You Receive: UGX {(Number(withdrawAmount) * 0.85).toLocaleString()}
                    </p>
                  )}
                </div>
                <button onClick={handleWithdrawSubmit} disabled={isProcessing} className={`w-full font-bold py-4 rounded-xl ${BTN_GRAD}`}>
                  {isProcessing ? "Processing..." : "Request Withdrawal"}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {isPasswordOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#171013] border border-[#E8B4A8]/25 w-full max-w-sm rounded-3xl p-6 shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-white">Change Password</h3>
              <button onClick={() => setIsPasswordOpen(false)} className="text-white/50 hover:text-white">✕</button>
            </div>
            {message.text && (
              <div className="text-center p-3 mb-4 rounded-xl text-sm font-medium border bg-red-500/15 text-red-300 border-red-400/30">
                {message.text}
              </div>
            )}
            <input type="password" placeholder="New password (min 6 chars)" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="w-full px-4 py-3 bg-white/5 border border-white/15 rounded-xl text-white mb-6" />
            <button onClick={handleChangePassword} disabled={isProcessing} className={`w-full font-bold py-4 rounded-xl ${BTN_GRAD}`}>
              {isProcessing ? "Saving..." : "Update Password"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}