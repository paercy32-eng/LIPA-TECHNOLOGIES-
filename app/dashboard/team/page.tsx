"use client";

import { useState, useEffect } from "react";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
const supabase = createClient(supabaseUrl, supabaseKey);

// 👇 Replace with your own heel images in /public if you want (e.g. "/heels1.jpg")
const HEEL_1 = "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?q=80&w=800&auto=format&fit=crop";
const HEEL_2 = "https://images.unsplash.com/photo-1515347619252-60a4bf4fff4f?q=80&w=800&auto=format&fit=crop";
const HEEL_3 = "https://images.unsplash.com/photo-1535043934128-cf0b28d52f95?q=80&w=800&auto=format&fit=crop";
const HEEL_4 = "https://images.unsplash.com/photo-1596704017254-9b121068fb31?q=80&w=800&auto=format&fit=crop";

export default function TeamPage() {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [referralCode, setReferralCode] = useState("Loading...");
  const [totalTeam, setTotalTeam] = useState(0);
  const [totalCommission, setTotalCommission] = useState(0);
  const [levelCounts, setLevelCounts] = useState({ 1: 0, 2: 0, 3: 0 });

  // View Team Modal State
  const [isViewTeamOpen, setIsViewTeamOpen] = useState(false);
  const [teamMembers, setTeamMembers] = useState<any[]>([]);
  const [isLoadingTeam, setIsLoadingTeam] = useState(false);
  const [activeTeamTab, setActiveTeamTab] = useState(1);

  useEffect(() => {
    const fetchTeamData = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from("profiles")
        .select("referral_code")
        .eq("id", user.id)
        .single();
      if (profile) setReferralCode(profile.referral_code);

      // Fetch referrals to count total + per-level
      const { data: referrals } = await supabase
        .from("referrals")
        .select("level")
        .eq("referrer_id", user.id);

      setTotalTeam(referrals?.length || 0);
      setLevelCounts({
        1: referrals?.filter((r) => r.level === 1).length || 0,
        2: referrals?.filter((r) => r.level === 2).length || 0,
        3: referrals?.filter((r) => r.level === 3).length || 0,
      });

      // Total commission
      const { data: commissions } = await supabase
        .from("transactions")
        .select("amount")
        .eq("user_id", user.id)
        .eq("type", "COMMISSION");
      const totalComm =
        commissions?.reduce((sum, tx) => sum + Number(tx.amount), 0) || 0;
      setTotalCommission(totalComm);
    };
    fetchTeamData();
  }, []);

  const fetchTeamMembers = async () => {
    setIsLoadingTeam(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: referrals } = await supabase
      .from("referrals")
      .select("level, referee_id")
      .eq("referrer_id", user.id);

    if (!referrals || referrals.length === 0) {
      setTeamMembers([]);
      setIsLoadingTeam(false);
      return;
    }

    const refereeIds = referrals.map((r) => r.referee_id);

    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, display_name, phone")
      .in("id", refereeIds);

    const { data: activeInvs } = await supabase
      .from("investments")
      .select("user_id")
      .in("user_id", refereeIds)
      .eq("status", "ACTIVE");

    const activeUserIds = activeInvs?.map((inv) => inv.user_id) || [];

    const mergedData = referrals.map((ref) => {
      const profile = profiles?.find((p) => p.id === ref.referee_id);
      return {
        id: ref.referee_id,
        level: ref.level,
        name: profile?.display_name || profile?.phone || "Unknown User",
        phone: profile?.phone || "N/A",
        isActive: activeUserIds.includes(ref.referee_id),
      };
    });

    setTeamMembers(mergedData);
    setIsLoadingTeam(false);
  };

  const handleOpenViewTeam = () => {
    setIsViewTeamOpen(true);
    fetchTeamMembers();
  };

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://soleroyale.site";
  const referralLink = `${origin}/?ref=${referralCode}`;

  const copyToClipboard = (text: string, type: "code" | "link") => {
    navigator.clipboard.writeText(text);
    if (type === "code") {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } else {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const filteredMembers = teamMembers.filter((m) => m.level === activeTeamTab);

  const levels = [
    { label: "LV1", rate: "30%", members: levelCounts[1] },
    { label: "LV2", rate: "3%", members: levelCounts[2] },
    { label: "LV3", rate: "1%", members: levelCounts[3] },
  ];

  return (
    <div className="min-h-screen bg-[#0d0709] text-white px-4 pt-6 pb-28">
      {/* Top 2 Invite Cards */}
      <div className="grid grid-cols-2 gap-3">
        <div className="relative h-32 rounded-2xl overflow-hidden border border-[#E8B4A8]/25">
          <img src={HEEL_1} alt="Invitation code" className="absolute inset-0 w-full h-full object-cover" />
          <div className="absolute inset-0 bg-black/65" />
          <div className="relative z-10 h-full flex flex-col items-center justify-center px-2 text-center">
            <p className="text-white font-black text-xl tracking-wide break-all leading-tight">
              {referralCode}
            </p>
            <p className="text-[#E8B4A8] text-[11px] font-bold tracking-widest mt-2">
              INVITATION CODE
            </p>
          </div>
        </div>

        <div className="relative h-32 rounded-2xl overflow-hidden border border-[#E8B4A8]/25">
          <img src={HEEL_2} alt="Invitation link" className="absolute inset-0 w-full h-full object-cover" />
          <div className="absolute inset-0 bg-black/65" />
          <div className="relative z-10 h-full flex flex-col items-center justify-center px-2 text-center">
            <p className="text-white font-bold text-[11px] leading-snug break-all">
              {referralLink}
            </p>
            <p className="text-[#E8B4A8] text-[11px] font-bold tracking-widest mt-1.5">
              INVITATION LINK
            </p>
          </div>
        </div>
      </div>

      {/* Copy Buttons */}
      <div className="grid grid-cols-2 gap-3 mt-3">
        <button
          onClick={() => copyToClipboard(referralCode, "code")}
          className="h-12 rounded-2xl font-bold text-[#1a0c10] bg-gradient-to-br from-[#f6d9cb] via-[#dfa593] to-[#bd7f6f] shadow-[0_6px_20px_rgba(189,127,111,0.35)] active:scale-[0.99]"
        >
          {copiedCode ? "Copied!" : "Copy code"}
        </button>
        <button
          onClick={() => copyToClipboard(referralLink, "link")}
          className="h-12 rounded-2xl font-bold text-[#1a0c10] bg-gradient-to-br from-[#f6d9cb] via-[#dfa593] to-[#bd7f6f] shadow-[0_6px_20px_rgba(189,127,111,0.35)] active:scale-[0.99]"
        >
          {copiedLink ? "Copied!" : "Copy link"}
        </button>
      </div>

      {/* Header */}
      <div className="flex items-end justify-between mt-7 mb-1">
        <h1 className="text-2xl font-black tracking-tight text-white">TEAM LEVELS</h1>
        <span className="text-white/50 text-xs">Grow your team, earn more</span>
      </div>

      <button
        onClick={handleOpenViewTeam}
        className="text-[#E8B4A8] font-bold text-sm mb-4"
      >
        View Referrals ›
      </button>

      {/* Levels Card */}
      <div className="rounded-2xl border border-[#E8B4A8]/20 bg-[#171013] p-5">
        {levels.map((lv, idx) => (
          <div key={lv.label}>
            <div className="mb-3">
              <span className="inline-block px-4 py-1.5 rounded-full text-[#1a0c10] font-black text-sm bg-gradient-to-br from-[#f6d9cb] via-[#dfa593] to-[#bd7f6f]">
                {lv.label}
              </span>
            </div>
            <div className="grid grid-cols-3 text-center pb-4">
              <div>
                <p className="text-xl font-black text-white">{lv.rate}</p>
                <p className="text-[11px] text-white/50 mt-1">Commission</p>
              </div>
              <div>
                <p className="text-xl font-black text-white">{lv.members}</p>
                <p className="text-[11px] text-white/50 mt-1">Members</p>
              </div>
              <div>
                <p className="text-xl font-black text-white">UGX 0</p>
                <p className="text-[11px] text-white/50 mt-1">Rewards</p>
              </div>
            </div>
            {idx < levels.length - 1 && (
              <div className="h-px bg-white/10 mb-4" />
            )}
          </div>
        ))}
      </div>

      {/* Bottom 2 Summary Cards */}
      <div className="grid grid-cols-2 gap-3 mt-5">
        <div className="relative h-28 rounded-2xl overflow-hidden border border-[#E8B4A8]/20">
          <img src={HEEL_3} alt="Total members" className="absolute inset-0 w-full h-full object-cover" />
          <div className="absolute inset-0 bg-black/60" />
          <div className="relative z-10 h-full flex flex-col justify-end p-4">
            <p className="text-[#E8B4A8] text-2xl font-black leading-none">{totalTeam}</p>
            <p className="text-white/80 text-xs mt-1">Total members</p>
          </div>
        </div>

        <div className="relative h-28 rounded-2xl overflow-hidden border border-[#E8B4A8]/20">
          <img src={HEEL_4} alt="Total rewards" className="absolute inset-0 w-full h-full object-cover" />
          <div className="absolute inset-0 bg-black/60" />
          <div className="relative z-10 h-full flex flex-col justify-end p-4">
            <p className="text-[#E8B4A8] text-2xl font-black leading-none">
              UGX {totalCommission.toLocaleString()}
            </p>
            <p className="text-white/80 text-xs mt-1">Total rewards</p>
          </div>
        </div>
      </div>

      {/* Rules */}
      <div className="mt-6 space-y-2 text-white/75 text-sm leading-relaxed">
        <p>1. Anyone joining on your code becomes level one, and pays you 30% of every recharge.</p>
        <p>2. Level two pays 3% and level three pays 1%.</p>
        <p>3. Rewards reach your balance the moment a recharge clears.</p>
      </div>

      {/* --- VIEW TEAM MODAL --- */}
      {isViewTeamOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#171013] border border-[#E8B4A8]/25 w-full max-w-md rounded-3xl p-6 shadow-2xl h-[80vh] flex flex-col">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-white">My Referrals</h3>
              <button
                onClick={() => setIsViewTeamOpen(false)}
                className="text-white/50 hover:text-white text-lg"
              >
                ✕
              </button>
            </div>

            <div className="flex space-x-2 mb-4">
              {[1, 2, 3].map((level) => (
                <button
                  key={level}
                  onClick={() => setActiveTeamTab(level)}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${
                    activeTeamTab === level
                      ? "bg-gradient-to-br from-[#f6d9cb] via-[#dfa593] to-[#bd7f6f] text-[#1a0c10] shadow-md"
                      : "bg-white/5 text-white/60 border border-white/10"
                  }`}
                >
                  Level {level}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              {isLoadingTeam ? (
                <div className="text-center text-white/50 mt-10">Loading referrals...</div>
              ) : filteredMembers.length === 0 ? (
                <div className="text-center text-white/50 mt-10 text-sm">
                  No referrals at Level {activeTeamTab} yet.
                </div>
              ) : (
                filteredMembers.map((member) => (
                  <div
                    key={member.id}
                    className="bg-white/5 border border-white/10 p-4 rounded-2xl flex justify-between items-center"
                  >
                    <div>
                      <p className="font-bold text-white text-sm">{member.name}</p>
                      {member.name !== member.phone && member.phone !== "N/A" && (
                        <p className="text-[10px] text-white/50">{member.phone}</p>
                      )}
                    </div>
                    <span
                      className={`text-[10px] px-2 py-1 rounded-md font-bold uppercase tracking-wider ${
                        member.isActive
                          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/30"
                          : "bg-white/10 text-white/50 border border-white/15"
                      }`}
                    >
                      {member.isActive ? "Active" : "Inactive"}
                    </span>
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