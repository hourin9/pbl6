import { useState } from "react";
import { login, sessionUser } from "../services/api";
import type { User } from "../types/models";
import {
  CursorGlow,
  NeuralScanCanvas,
  TiltGlassCard,
} from "../components/InteractiveEffects";

interface Props {
  role: "doctor" | "admin";
  theme: "light" | "dark";
  onToggleTheme: () => void;
  onLogin: (user: User) => void;
  onBack: () => void;
}

export default function LiveAuthPage({ role, theme, onToggleTheme, onLogin, onBack }: Props) {
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const isAdmin = role === "admin";

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await login(name.trim(), password);
      const fullName = response?.fullName || name.trim();
      onLogin(sessionUser(name.trim(), fullName, role));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Đăng nhập thất bại. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  }

  const isLight = theme === "light";

  return (
    <main
      className={`ns-auth-page relative min-h-screen overflow-hidden flex flex-col items-center justify-center px-4 py-12 ${
        isLight ? "bg-[#f4f9fc] text-[#0a2530]" : "bg-[#020510] text-white"
      }`}
      data-theme={theme}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          background: isLight
            ? "radial-gradient(ellipse 65% 55% at 20% 20%, rgba(14, 165, 233, 0.14), transparent 62%), radial-gradient(ellipse 55% 50% at 85% 82%, rgba(16, 185, 129, 0.12), transparent 62%), #f4f9fc"
            : "radial-gradient(ellipse 65% 55% at 50% 25%, rgba(0, 245, 255, 0.11), transparent 65%), radial-gradient(ellipse 55% 50% at 80% 85%, rgba(167, 139, 250, 0.1), transparent 65%), #020510",
        }}
      />
      {!isLight && <NeuralScanCanvas />}
      <CursorGlow variant={theme} />

      <button
        type="button"
        onClick={onBack}
        className={`fixed top-6 left-6 z-20 inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 font-mono-data text-xs font-semibold backdrop-blur-xl transition-all hover:-translate-y-0.5 ${
          isLight
            ? "border-[#0b8a7e]/20 bg-white/85 text-[#0f3d47] hover:border-[#0b8a7e]/50 hover:text-[#0b8a7e]"
            : "border-[#00f5ff]/25 bg-[#040c1d]/80 text-[#c8e8ff] hover:border-[#00f5ff]/60 hover:text-[#00f5ff]"
        }`}
      >
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-4 w-4">
          <path strokeLinecap="round" strokeLinejoin="round" d="M16 10H4m5 5-5-5 5-5" />
        </svg>
        Trang chủ
      </button>

      <button
        type="button"
        onClick={onToggleTheme}
        aria-label={isLight ? "Chuyển sang giao diện tối" : "Chuyển sang giao diện sáng"}
        title={isLight ? "Giao diện tối" : "Giao diện sáng"}
        className={`fixed top-6 right-6 z-20 inline-flex h-10 w-10 items-center justify-center rounded-xl border text-base backdrop-blur-xl transition-all hover:-translate-y-0.5 ${
          isLight
            ? "border-[#0b8a7e]/20 bg-white/85 text-[#0f3d47] hover:border-[#0b8a7e]/50 hover:text-[#0b8a7e]"
            : "border-[#00f5ff]/25 bg-[#040c1d]/80 text-[#00f5ff] hover:border-[#00f5ff]/60"
        }`}
      >
        <span aria-hidden="true">{isLight ? "☾" : "☀"}</span>
      </button>

      <TiltGlassCard
        className="relative z-10 w-full max-w-md"
        maxTilt={4.5}
        scale={1.008}
        glowColor={isAdmin ? "rgba(167, 139, 250, 0.28)" : "rgba(0, 245, 255, 0.28)"}
      >
        <div className="p-8 sm:p-9">
          <header className="mb-7 text-center">
            <div className="mx-auto mb-4 flex items-center justify-center gap-3">
              <span className="ns-logo-ring" aria-hidden="true" />
              <span className="ns-brand-wordmark">NEURASCAN</span>
            </div>

            <div
              className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1 font-mono-data text-[11px] font-semibold tracking-wider ${
                isAdmin
                  ? isLight
                    ? "border-[#7c3aed]/25 bg-[#f5f3ff] text-[#6d28d9]"
                    : "border-[#a78bfa]/35 bg-[#a78bfa]/10 text-[#c4b5fd]"
                  : isLight
                    ? "border-[#0b8a7e]/25 bg-[#ecfdf5] text-[#0b7a72]"
                    : "border-[#00f5ff]/30 bg-[#00f5ff]/10 text-[#00f5ff]"
              }`}
            >
              <span className={`h-2 w-2 rounded-full animate-pulse ${isAdmin ? "bg-[#a78bfa]" : isLight ? "bg-[#0b8a7e]" : "bg-[#00ff88]"}`} />
              {isAdmin ? "Cổng Quản trị hệ thống" : "Cổng Bác sĩ chẩn đoán"}
            </div>

            <h1 className={`mt-5 font-display text-3xl font-bold tracking-tight ${isLight ? "text-[#0a2530]" : "text-white"}`}>Đăng nhập</h1>
          </header>

          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block">
              <span className={`mb-1.5 block font-mono-data text-[11px] font-semibold tracking-widest ${isLight ? "text-[#466470]" : "text-[#c8e8ff]/70"}`}>
                TÊN ĐĂNG NHẬP
              </span>
              <input
                required
                autoComplete="username"
                value={name}
                onChange={event => setName(event.target.value)}
                className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition-all ${
                  isLight
                    ? "border-[#0b8a7e]/20 bg-white/90 text-[#0a2530] focus:border-[#0b8a7e] focus:bg-white focus:ring-4 focus:ring-[#0ea5e9]/15"
                    : "border-[#00f5ff]/20 bg-[#020817]/85 text-white focus:border-[#00f5ff] focus:bg-[#030d24] focus:ring-4 focus:ring-[#00f5ff]/15"
                }`}
              />
            </label>

            <label className="block">
              <span className={`mb-1.5 block font-mono-data text-[11px] font-semibold tracking-widest ${isLight ? "text-[#466470]" : "text-[#c8e8ff]/70"}`}>
                MẬT KHẨU
              </span>
              <div className="relative">
                <input
                  required
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={event => setPassword(event.target.value)}
                  className={`w-full rounded-xl border px-4 py-3 pr-11 text-sm outline-none transition-all ${
                    isLight
                      ? "border-[#0b8a7e]/20 bg-white/90 text-[#0a2530] focus:border-[#0b8a7e] focus:bg-white focus:ring-4 focus:ring-[#0ea5e9]/15"
                      : "border-[#00f5ff]/20 bg-[#020817]/85 text-white focus:border-[#00f5ff] focus:bg-[#030d24] focus:ring-4 focus:ring-[#00f5ff]/15"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(prev => !prev)}
                  aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  className={`absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 transition-colors ${
                    isLight
                      ? "text-[#466470] hover:bg-[#0b8a7e]/10 hover:text-[#0b8a7e]"
                      : "text-[#c8e8ff]/60 hover:bg-[#00f5ff]/10 hover:text-[#00f5ff]"
                  }`}
                >
                  {showPassword ? (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-4 w-4">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-4 w-4">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  )}
                </button>
              </div>
            </label>

            {error && (
              <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-[#ff5a79]/35 bg-[#ff5a79]/10 p-3.5 text-xs text-[#ff8aa0]">
                <svg viewBox="0 0 20 20" fill="currentColor" className="mt-0.5 h-4 w-4 shrink-0">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-5a.75.75 0 01.75.75v4.5a.75.75 0 01-1.5 0v-4.5A.75.75 0 0110 5zm0 10a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                </svg>
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !name.trim() || !password}
              className={`ns-btn ns-btn-lg mt-2 w-full disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-45 ${
                isAdmin ? "ns-btn-violet" : "ns-btn-primary"
              }`}
            >
              {loading ? (
                <span className="inline-flex items-center gap-2">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#020510]/35 border-t-[#020510]" />
                  Đang đăng nhập…
                </span>
              ) : (
                "Đăng nhập"
              )}
            </button>
          </form>
        </div>
      </TiltGlassCard>
    </main>
  );
}
