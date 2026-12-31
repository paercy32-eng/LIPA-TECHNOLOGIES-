"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const HomeIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    <polyline points="9 22 9 12 15 12 15 22" />
  </svg>
);

const ProductsIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
    <line x1="3" y1="6" x2="21" y2="6" />
    <path d="M16 10a4 4 0 0 1-8 0" />
  </svg>
);

const TeamIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
);

const AccountIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <circle cx="12" cy="10" r="3" />
    <path d="M7 20.662V19a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v1.662" />
  </svg>
);

const ClockIcon = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#1a0c10" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="9" />
    <polyline points="12 7 12 12 15.5 14" />
  </svg>
);

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  const navItems = [
    { name: "Home", path: "/dashboard/home", icon: <HomeIcon /> },
    { name: "Products", path: "/dashboard/income", icon: <ProductsIcon /> },
    { name: "Team", path: "/dashboard/team", icon: <TeamIcon /> },
    { name: "Account", path: "/dashboard/profile", icon: <AccountIcon /> },
  ];

  const isActive = (path: string) => pathname === path || pathname.startsWith(path + "/");

  return (
    <div className="min-h-screen bg-[#0d0709] text-white pb-24">
      <main>{children}</main>

      <nav className="fixed bottom-0 left-0 right-0 z-50">
        {/* Floating center clock button */}
        <button
          onClick={() => alert("Daily check-in coming soon")}
          aria-label="Check-in"
          className="absolute left-1/2 -translate-x-1/2 -top-8 w-16 h-16 rounded-full bg-gradient-to-br from-[#f6d9cb] via-[#dfa593] to-[#bd7f6f] shadow-[0_10px_30px_rgba(189,127,111,0.55)] border-[3px] border-[#120b0e] flex items-center justify-center active:scale-95 transition-transform"
        >
          <ClockIcon />
        </button>

        <div className="bg-[#120b0e] border-t border-[#E8B4A8]/15 px-2 pt-2 pb-3">
          <div className="grid grid-cols-5 items-end">
            {/* Home */}
            <Link
              href="/dashboard/home"
              className={`flex flex-col items-center gap-1 py-1.5 rounded-2xl transition-colors ${
                isActive("/dashboard/home")
                  ? "text-[#EDC9B9] bg-[#E8B4A8]/12"
                  : "text-white/50 hover:text-white/80"
              }`}
            >
              <HomeIcon />
              <span className="text-[11px] font-semibold">Home</span>
            </Link>

            {/* Products */}
            <Link
              href="/dashboard/income"
              className={`flex flex-col items-center gap-1 py-1.5 rounded-2xl transition-colors ${
                isActive("/dashboard/income")
                  ? "text-[#EDC9B9] bg-[#E8B4A8]/12"
                  : "text-white/50 hover:text-white/80"
              }`}
            >
              <ProductsIcon />
              <span className="text-[11px] font-semibold">Products</span>
            </Link>

            {/* Spacer for center button */}
            <div className="h-10" />

            {/* Team */}
            <Link
              href="/dashboard/team"
              className={`flex flex-col items-center gap-1 py-1.5 rounded-2xl transition-colors ${
                isActive("/dashboard/team")
                  ? "text-[#EDC9B9] bg-[#E8B4A8]/12"
                  : "text-white/50 hover:text-white/80"
              }`}
            >
              <TeamIcon />
              <span className="text-[11px] font-semibold">Team</span>
            </Link>

            {/* Account */}
            <Link
              href="/dashboard/profile"
              className={`flex flex-col items-center gap-1 py-1.5 rounded-2xl transition-colors ${
                isActive("/dashboard/profile")
                  ? "text-[#EDC9B9] bg-[#E8B4A8]/12"
                  : "text-white/50 hover:text-white/80"
              }`}
            >
              <AccountIcon />
              <span className="text-[11px] font-semibold">Account</span>
            </Link>
          </div>
        </div>
      </nav>
    </div>
  );
}