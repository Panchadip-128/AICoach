"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bot,
  CheckCircle2,
  ChevronDown,
  Compass,
  Crosshair,
  FileCheck2,
  FileText,
  FolderGit2,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  MessageSquareCode,
  Plus,
  Search,
  Target,
  Trophy,
  UserPlus,
  X,
} from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import { DEMO_PERSONA_LIST } from "@/lib/demo-personas";
import { cn } from "@/lib/cn";
import {
  RoleEntryGate,
  ROLE_SESSION_STORAGE,
  type RoleSession,
} from "@/components/RoleEntryGate";

const PRIMARY_NAV = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/evidence", label: "Evidence Lab", icon: FileCheck2 },
  { href: "/skills", label: "Skill Diagnostics", icon: Target },
  { href: "/roadmap", label: "Roadmap", icon: Map },
  { href: "/projects", label: "Projects", icon: FolderGit2 },
  { href: "/interview", label: "Interviews", icon: MessageSquareCode },
];

const SECONDARY_NAV = [
  { href: "/evaluation", label: "Evaluation", icon: FileCheck2 },
  { href: "/jobs", label: "Job Match & ATS", icon: Crosshair },
  { href: "/explore", label: "Career Explorer", icon: Compass },
  { href: "/onboarding", label: "Profile Setup", icon: UserPlus },
  { href: "/copilot", label: "AI Copilot", icon: Bot },
  { href: "/achievements", label: "Achievements", icon: Trophy },
  { href: "/resume", label: "Resume Export", icon: FileText },
];

const ALL_NAV = [...PRIMARY_NAV, ...SECONDARY_NAV];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    state,
    aiStatus,
    customApiKey,
    setCustomApiKey,
    switchDemoPersona,
    startFreshStudent,
    toasts,
    dismissToast,
  } = useWorkspace();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [personaDropdownOpen, setPersonaDropdownOpen] = useState(false);
  const [keyModalOpen, setKeyModalOpen] = useState(false);
  const [keyDraft, setKeyDraft] = useState(customApiKey);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState("");
  const [roleSession, setRoleSession] = useState<RoleSession | null>(null);
  const [roleLoaded, setRoleLoaded] = useState(false);

  React.useEffect(() => {
    try {
      const saved = window.localStorage.getItem(ROLE_SESSION_STORAGE);
      if (saved) {
        const parsed = JSON.parse(saved) as RoleSession;
        if (parsed?.role === "student" || parsed?.role === "reviewer") {
          setRoleSession(parsed);
        }
      }
    } catch {
      // ignore storage errors
    } finally {
      setRoleLoaded(true);
    }
  }, []);

  const handleSelectRoleSession = (session: RoleSession) => {
    setRoleSession(session);
    try {
      window.localStorage.setItem(ROLE_SESSION_STORAGE, JSON.stringify(session));
    } catch {
      // ignore
    }
  };

  const handleSwitchRole = () => {
    setRoleSession(null);
    try {
      window.localStorage.removeItem(ROLE_SESSION_STORAGE);
    } catch {
      // ignore
    }
    router.push("/");
  };

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteQuery("");
        setPaletteOpen((v) => !v);
      } else if (e.key === "Escape") {
        setPaletteOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const isLive = aiStatus.activeConfigured || aiStatus.lastProvider === "gemini";

  const paletteItems = [
    ...ALL_NAV.map((n) => ({
      id: n.href,
      label: `Go to ${n.label}`,
      hint: "ROUTE",
      run: () => router.push(n.href),
    })),
    ...DEMO_PERSONA_LIST.map((p) => ({
      id: p.id,
      label: `Switch sample: ${p.label}`,
      hint: p.badge,
      run: () => switchDemoPersona(p.id),
    })),
    {
      id: "key",
      label: "Configure AI engine key",
      hint: "ENGINE",
      run: () => {
        setKeyDraft(customApiKey);
        setKeyModalOpen(true);
      },
    },
  ];
  const filteredPalette = paletteItems.filter((i) =>
    i.label.toLowerCase().includes(paletteQuery.toLowerCase())
  );

  // Show zero-friction Role-Based Studio Entry on "/" before a role is chosen.
  // Direct links like "/evidence" remain immediately accessible without a gate.
  if (roleLoaded && !roleSession && pathname === "/") {
    return <RoleEntryGate onSelectSession={handleSelectRoleSession} />;
  }

  return (
    <div className="min-h-screen flex bg-dot-grid text-[#0D241C]">
      {/* Compact Crisp Left Navigation Rail */}
      <aside className="hidden lg:flex lg:flex-col lg:w-56 lg:fixed lg:inset-y-0 border-r border-[#0D241C] bg-[#FAFBF8] z-30">
        {/* Brand Wordmark */}
        <div className="px-4 pt-5 pb-4">
          <Link href="/" className="inline-flex items-baseline gap-1.5">
            <span className="text-xl font-extrabold tracking-tight text-[#0D241C]">
              PathForge
            </span>
            <span className="inline-flex gap-0.5 items-end h-3.5" aria-hidden="true">
              <span className="w-1 h-1.5 bg-[#84CC16]" />
              <span className="w-1 h-2.5 bg-[#84CC16]" />
              <span className="w-1 h-3.5 bg-[#0D241C]" />
            </span>
          </Link>
        </div>

        {/* Primary Hard-Shadow Lime Action into Signature Evidence Lab */}
        <div className="px-4 pb-4">
          <Link
            href="/evidence"
            className="btn-lime w-full py-2 px-3 text-xs flex items-center justify-center gap-1.5"
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
            Evidence Lab
          </Link>
        </div>

        {/* Primary Nav List */}
        <nav aria-label="Primary navigation" className="px-2.5 space-y-0.5">
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2.5 px-3 py-2 text-[13px] rounded-[2px] transition-colors",
                  active
                    ? "bg-[#E2FA9B] text-[#0D241C] font-bold border-l-[3px] border-[#0D241C] pl-[9px]"
                    : "text-[#354B43] hover:bg-[#EFF5EE] hover:text-[#0D241C] font-medium"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Secondary Links (Quiet ruled divider) */}
        <div className="mx-4 my-3.5 border-t border-[#CBD7D0]" />
        <nav aria-label="Secondary tools" className="flex-1 px-4 space-y-1.5 overflow-y-auto">
          {SECONDARY_NAV.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "block text-xs py-0.5 transition-colors",
                  active
                    ? "font-bold text-[#0D241C] underline underline-offset-4 decoration-2"
                    : "text-[#4A6158] hover:text-[#0D241C] hover:underline underline-offset-4"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Bottom Profile, Active Role & Engine Status */}
        <div className="p-4 border-t border-[#CBD7D0] space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-[2px] border border-[#0D241C] bg-[#EFF5EE] text-[#0D241C]">
              {roleSession?.role === "reviewer" ? "REVIEWER / JUDGE" : "STUDENT ROLE"}
            </span>
            <button
              type="button"
              onClick={handleSwitchRole}
              className="inline-flex items-center gap-1 font-mono text-[10px] text-[#4A6158] hover:text-[#0D241C] underline cursor-pointer"
              title="Switch Role or Sign Out"
            >
              <LogOut className="h-3 w-3" />
              Switch
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              setKeyDraft(customApiKey);
              setKeyModalOpen(true);
            }}
            className="w-full text-left flex items-center justify-between text-[11px] font-mono text-[#4A6158] hover:text-[#0D241C] cursor-pointer"
          >
            <span>{isLive ? "LIVE AI" : "LOCAL DEMO"}</span>
            <span className="underline">Config</span>
          </button>
          <div className="text-xs font-semibold text-[#0D241C] truncate">
            {roleSession?.role === "reviewer"
              ? "Mentor / Judge"
              : state.profile.name || "Student"}
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-56 flex flex-col min-w-0">
        {/* Minimal Top Utility Strip */}
        <header className="sticky top-0 z-20 h-12 bg-[#FAFBF8]/95 border-b border-[#CBD7D0] px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 border border-[#0D241C] rounded-[2px] bg-white text-[#0D241C]"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setPersonaDropdownOpen((v) => !v)}
                className="flex items-center gap-2 px-2.5 py-1 rounded-[2px] border border-[#CBD7D0] bg-white hover:border-[#0D241C] text-xs font-medium text-[#0D241C]"
              >
                <span className="truncate max-w-[155px] sm:max-w-[260px]">
                  {state.profile.name || "New Student"} ·{" "}
                  <span className="text-[#4A6158]">
                    {state.profile.careerGoal || "Undecided"}
                  </span>
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-[#4A6158] shrink-0" />
              </button>

              {personaDropdownOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setPersonaDropdownOpen(false)}
                  />
                  <div className="absolute left-0 mt-1.5 w-80 rounded-[3px] bg-white border border-[#0D241C] shadow-[3px_4px_0_#0D241C] p-2 z-40">
                    <div className="px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-[#4A6158]">
                      Illustrative Sample Profiles
                    </div>
                    <div className="divide-y divide-[#E4EBE6]">
                      {DEMO_PERSONA_LIST.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            switchDemoPersona(p.id);
                            setPersonaDropdownOpen(false);
                          }}
                          className={cn(
                            "w-full text-left px-2.5 py-2 flex flex-col gap-0.5 hover:bg-[#EFF5EE]",
                            state.personaId === p.id && "bg-[#E2FA9B]/60"
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#0D241C]">{p.label}</span>
                            <span className="font-mono text-[10px] text-[#4A6158]">{p.badge}</span>
                          </div>
                          <span className="text-[11px] text-[#4A6158]">{p.summary}</span>
                        </button>
                      ))}
                    </div>
                    <div className="pt-2 mt-1 border-t border-[#CBD7D0]">
                      <button
                        type="button"
                        onClick={() => {
                          startFreshStudent();
                          setPersonaDropdownOpen(false);
                          router.push("/onboarding");
                        }}
                        className="w-full py-1.5 px-2.5 bg-[#0D241C] text-white text-xs font-semibold rounded-[2px]"
                      >
                        + Blank Student Profile
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setPaletteQuery("");
                setPaletteOpen(true);
              }}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] border border-[#CBD7D0] bg-white hover:border-[#0D241C] text-xs text-[#4A6158]"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Jump</span>
              <kbd className="font-mono text-[10px] text-[#0D241C] ml-1">Ctrl K</kbd>
            </button>
            <Link
              href="/evidence"
              className="lg:hidden btn-lime px-2.5 py-1 text-[11px] inline-flex items-center gap-1"
            >
              <Plus className="h-3 w-3" /> Evidence
            </Link>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-8 py-6 max-w-6xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#0D241C]/40" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative w-64 max-w-[85vw] bg-[#FAFBF8] border-r border-[#0D241C] h-full flex flex-col z-10">
            <div className="flex items-center justify-between px-4 h-12 border-b border-[#CBD7D0]">
              <span className="font-extrabold text-[#0D241C]">PathForge</span>
              <button type="button" onClick={() => setMobileMenuOpen(false)} aria-label="Close menu">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-3">
              <Link
                href="/evidence"
                onClick={() => setMobileMenuOpen(false)}
                className="btn-lime w-full py-2 px-3 text-xs flex items-center justify-center gap-1.5"
              >
                <Plus className="h-3.5 w-3.5" /> Evidence Lab
              </Link>
            </div>
            <nav className="flex-1 px-2.5 space-y-0.5 overflow-y-auto pb-4">
              {ALL_NAV.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      "flex items-center gap-2.5 px-3 py-2 text-xs rounded-[2px]",
                      active
                        ? "bg-[#E2FA9B] font-bold text-[#0D241C] border-l-[3px] border-[#0D241C]"
                        : "text-[#354B43]"
                    )}
                  >
                    <Icon className="h-4 w-4" /> {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      {/* Engine Config Modal */}
      {keyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0D241C]/45">
          <div className="w-full max-w-md rounded-[3px] bg-white border border-[#0D241C] shadow-[4px_5px_0_#0D241C] p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#CBD7D0] pb-2.5">
              <div className="flex items-center gap-2 font-bold text-sm">
                <KeyRound className="h-4 w-4" /> AI Engine Status
              </div>
              <button type="button" onClick={() => setKeyModalOpen(false)} aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="font-mono text-xs text-[#4A6158] space-y-1 bg-[#EFF5EE] p-3 rounded-[2px] border border-[#CBD7D0]">
              <div>GEMINI_SERVER: {aiStatus.serverConfigured ? "LIVE" : "UNSET"}</div>
              <div>HF_SERVER: {aiStatus.hfConfigured ? "CONFIGURED" : "UNSET"}</div>
              <div>MODEL: {aiStatus.model}</div>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setCustomApiKey(keyDraft);
                setKeyModalOpen(false);
              }}
              className="space-y-3"
            >
              <input
                type="password"
                value={keyDraft}
                onChange={(e) => setKeyDraft(e.target.value)}
                placeholder="Optional session Gemini API key override..."
                className="w-full px-3 py-2 border border-[#0D241C] rounded-[2px] text-xs font-mono"
              />
              <div className="flex justify-end gap-2">
                {customApiKey && (
                  <button
                    type="button"
                    onClick={() => {
                      setKeyDraft("");
                      setCustomApiKey("");
                      setKeyModalOpen(false);
                    }}
                    className="px-3 py-1.5 text-xs text-[#4A6158] underline"
                  >
                    Clear
                  </button>
                )}
                <button type="submit" className="btn-lime px-4 py-1.5 text-xs">
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Command Palette */}
      {paletteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-[14vh] px-4 bg-[#0D241C]/40"
          onClick={() => setPaletteOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-[3px] bg-white border border-[#0D241C] shadow-[4px_5px_0_#0D241C] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 px-3.5 border-b border-[#0D241C]">
              <Search className="h-4 w-4 text-[#4A6158]" />
              <input
                autoFocus
                value={paletteQuery}
                onChange={(e) => setPaletteQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && filteredPalette[0]) {
                    filteredPalette[0].run();
                    setPaletteOpen(false);
                  }
                }}
                placeholder="Jump to a tool or switch sample..."
                className="flex-1 py-3 text-sm focus:outline-none"
              />
            </div>
            <div className="max-h-72 overflow-y-auto divide-y divide-[#E4EBE6]">
              {filteredPalette.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    item.run();
                    setPaletteOpen(false);
                  }}
                  className="w-full flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-[#EFF5EE] text-left"
                >
                  <span className="text-sm text-[#0D241C]">{item.label}</span>
                  <span className="font-mono text-[10px] text-[#4A6158]">{item.hint}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Minimal Toast Stack */}
      <div className="no-print fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-[3px] border border-[#0D241C] shadow-[2px_3px_0_#0D241C] bg-white text-xs font-medium text-[#0D241C]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0D241C]" />
            <span className="flex-1">{t.title}</span>
            <button type="button" onClick={() => dismissToast(t.id)} aria-label="Dismiss">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
