"use client";

import { useState, useEffect, Suspense } from "react";
import { createClient } from "@supabase/supabase-js";
import { useRouter, useSearchParams } from "next/navigation";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
const supabase = createClient(supabaseUrl, supabaseKey);

// 👇 Swap this for your own heel image, e.g. put heels.jpg in /public and use "/heels.jpg"
const BG_IMAGE =
  "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?q=80&w=1600&auto=format&fit=crop";

const ICON = "#E8B4A8";

const PhoneIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={ICON} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="6" y="2" width="12" height="20" rx="2.5" />
    <line x1="11" y1="18" x2="13" y2="18" />
  </svg>
);

const LockIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={ICON} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="4" y="11" width="16" height="10" rx="2.5" />
    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
  </svg>
);

const CodeIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={ICON} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="8 6 3 12 8 18" />
    <polyline points="16 6 21 12 16 18" />
  </svg>
);

const EyeIcon = ({ open }: { open: boolean }) =>
  open ? (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
      <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  ) : (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );

function AuthForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [isLogin, setIsLogin] = useState(true);
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [referralCode, setReferralCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState({ text: "", isError: false });
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const ref = searchParams.get("ref");
    if (ref) {
      setReferralCode(ref);
      setIsLogin(false);
    }
  }, [searchParams]);

  // Generates ALL possible email formats for past/current users
  const getEmailFormats = (phoneNumber: string) => {
    let clean = phoneNumber.trim().replace(/\D/g, "");
    let noZero = clean.startsWith("0") ? clean.substring(1) : clean;
    let noCode = noZero.startsWith("256") ? noZero.substring(3) : noZero;

    return [
      `256${noCode}@novida.co`, // Current Standard
      `256${noCode}@lipa.co`,   // Old Domain
      `256${clean}@novida.co`,  // Old Format (kept 0)
      `256${clean}@lipa.co`,    // Oldest Format
      `${noCode}@novida.co`,    // Just in case
    ];
  };

  const handleAuth = async () => {
    if (!phone || !password) return setMessage({ text: "Please fill all required fields", isError: true });
    if (!isLogin && password !== confirmPassword) return setMessage({ text: "Passwords do not match", isError: true });
    if (password.length < 6) return setMessage({ text: "Password must be at least 6 characters", isError: true });

    setIsLoading(true);
    setMessage({ text: isLogin ? "Signing in..." : "Creating account...", isError: false });

    const possibleEmails = getEmailFormats(phone);

    try {
      if (isLogin) {
        let loggedIn = false;
        let authData = null;

        for (const email of possibleEmails) {
          const { data, error } = await supabase.auth.signInWithPassword({ email, password });
          if (!error && data.user) {
            authData = data;
            loggedIn = true;
            break;
          }
        }

        if (!loggedIn || !authData) {
          throw new Error("Invalid login credentials. Please check your phone number and password.");
        }

        const { data: profile } = await supabase.from("profiles").select("is_admin").eq("id", authData.user.id).single();
        if (profile?.is_admin) router.push("/admin");
        else router.push("/dashboard/home");
      } else {
        const email = possibleEmails[0];
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { referred_by: referralCode || null } },
        });
        if (error) throw error;
        setMessage({ text: "Account created! You can now log in.", isError: false });
        setIsLogin(true);
        setPassword("");
        setConfirmPassword("");
      }
    } catch (error: any) {
      setMessage({ text: error.message || "Authentication failed", isError: true });
    } finally {
      setIsLoading(false);
    }
  };

  const switchMode = () => {
    setIsLogin(!isLogin);
    setMessage({ text: "", isError: false });
    setPassword("");
    setConfirmPassword("");
  };

  const inputBox =
    "flex items-center gap-3 w-full h-14 px-4 rounded-2xl bg-black/35 backdrop-blur-md border border-white/25 focus-within:border-[#E8B4A8]/80 transition-colors";

  return (
    <div className="w-full">
      <h1 className="text-[#EDC9B9] text-[32px] font-bold tracking-wide mb-7 drop-shadow-md">
        Sole Royale
      </h1>

      {message.text && (
        <div
          className={`text-center p-3 mb-5 rounded-xl text-sm font-medium border backdrop-blur-md ${
            message.isError
              ? "bg-red-500/20 text-red-200 border-red-400/30"
              : "bg-emerald-500/20 text-emerald-200 border-emerald-400/30"
          }`}
        >
          {message.text}
        </div>
      )}

      <div className="space-y-4">
        {/* Phone */}
        <div className={inputBox}>
          <PhoneIcon />
          <span className="text-white font-semibold text-base">+256</span>
          <input
            type="tel"
            placeholder={isLogin ? "Enter phone number" : "Phone number"}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="flex-1 bg-transparent text-white placeholder-white/50 text-base focus:outline-none"
          />
        </div>

        {/* Password */}
        <div className={inputBox}>
          <LockIcon />
          <input
            type={showPassword ? "text" : "password"}
            placeholder={isLogin ? "Enter password" : "Set password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="flex-1 bg-transparent text-white placeholder-white/50 text-base focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="shrink-0 hover:opacity-80 transition-opacity"
          >
            <EyeIcon open={showPassword} />
          </button>
        </div>

        {!isLogin && (
          <>
            {/* Confirm Password */}
            <div className={inputBox}>
              <LockIcon />
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Confirm password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="flex-1 bg-transparent text-white placeholder-white/50 text-base focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="shrink-0 hover:opacity-80 transition-opacity"
              >
                <EyeIcon open={showPassword} />
              </button>
            </div>

            {/* Invite code */}
            <div className={inputBox}>
              <CodeIcon />
              <input
                type="text"
                placeholder="Invite code (optional)"
                value={referralCode}
                onChange={(e) => setReferralCode(e.target.value)}
                className="flex-1 bg-transparent text-white placeholder-white/50 text-base focus:outline-none uppercase"
              />
            </div>
          </>
        )}

        {/* Go to register (login only) */}
        {isLogin && (
          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={switchMode}
              className="text-white font-semibold text-[15px] underline underline-offset-4 decoration-white/80 hover:text-[#EDC9B9]"
            >
              Go to register ›
            </button>
          </div>
        )}

        {/* Main button */}
        <button
          onClick={handleAuth}
          disabled={isLoading}
          className={`w-full h-14 rounded-2xl font-bold text-lg text-[#1a0c10] transition-all mt-2 ${
            isLoading
              ? "bg-[#bd7f6f]/60 cursor-not-allowed"
              : "bg-gradient-to-br from-[#f6d9cb] via-[#dfa593] to-[#bd7f6f] shadow-[0_10px_30px_rgba(189,127,111,0.4)] active:scale-[0.99]"
          }`}
        >
          {isLoading ? "Processing..." : isLogin ? "Log In" : "Register Now"}
        </button>
      </div>

      {/* Bottom links */}
      {isLogin ? (
        <div className="mt-6 text-center">
          <button type="button" className="text-white/70 text-[15px] hover:text-white/90">
            Forgot password?
          </button>
        </div>
      ) : (
        <div className="mt-7 text-center text-[15px]">
          <span className="text-white/70">Already have an account? </span>
          <button type="button" onClick={switchMode} className="text-[#E8B4A8] font-bold hover:underline">
            Go to login ›
          </button>
        </div>
      )}
    </div>
  );
}

export default function AuthPage() {
  return (
    <main className="min-h-screen relative flex flex-col bg-black">
      <div className="fixed inset-0 z-0">
        <img src={BG_IMAGE} alt="Sole Royale" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-black/60" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#2b0f1a]/40 via-black/30 to-black/85" />
      </div>

      <div className="relative z-10 flex-1 flex flex-col justify-center w-full max-w-md mx-auto px-6 py-10">
        <Suspense fallback={<div className="text-white/70 text-center py-10">Loading...</div>}>
          <AuthForm />
        </Suspense>
      </div>
    </main>
  );
}