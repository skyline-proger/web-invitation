import { useState } from "react";
import { AlertTriangle, Eye, EyeOff, KeyRound, Loader2, Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import { loginAdmin } from "../api";
import { getAdminCopy } from "../lib/i18n";

export default function AdminLogin({
  lang,
  onLangChange,
  configured = true,
  onAuthenticated,
}) {
  const copy = getAdminCopy(lang);
  const [secret, setSecret] = useState("");
  const [showSecret, setShowSecret] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    if (!secret.trim() || submitting) return;

    setSubmitting(true);
    setErrorMessage("");
    try {
      const session = await loginAdmin(secret.trim());
      setSecret("");
      onAuthenticated?.(session);
    } catch (error) {
      if (error?.status === 429 || error?.code === "RATE_LIMITED") {
        setErrorMessage(copy.rateLimitError);
      } else if (
        error?.status === 503 ||
        error?.code === "ADMIN_NOT_CONFIGURED"
      ) {
        setErrorMessage(copy.notConfiguredWarning);
      } else {
        setErrorMessage(copy.invalidSecretError);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F6F2] text-stone-900 font-editorial flex flex-col">
      {/* Subtle Top Brand Strip */}
      <header className="w-full border-b border-stone-200/80 bg-white/80 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img
              src="/brand/logo-icon-emerald-card.png"
              alt="MyShaqyru.kz"
              className="w-7 h-7 rounded-lg object-cover shadow-sm"
            />
            <span className="font-royal text-xl font-semibold tracking-tight text-[#0E3A30]">
              MyShaqyru Studio
            </span>
          </div>

          <div
            role="group"
            aria-label="Language"
            className="inline-flex items-center rounded-lg border border-stone-300 bg-white p-0.5 text-[11px] font-semibold tracking-wider"
          >
            <button
              type="button"
              onClick={() => onLangChange("kz")}
              aria-pressed={lang === "kz"}
              className={cn(
                "rounded-md px-2.5 py-1 transition-colors",
                lang === "kz"
                  ? "bg-[#0E3A30] text-white"
                  : "text-stone-600 hover:text-stone-950",
              )}
            >
              ҚАЗ
            </button>
            <button
              type="button"
              onClick={() => onLangChange("ru")}
              aria-pressed={lang === "ru"}
              className={cn(
                "rounded-md px-2.5 py-1 transition-colors",
                lang === "ru"
                  ? "bg-[#0E3A30] text-white"
                  : "text-stone-600 hover:text-stone-950",
              )}
            >
              РУС
            </button>
          </div>
        </div>
      </header>

      {/* Centered Login Atelier Card */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md rounded-2xl bg-white border border-stone-200/90 shadow-[0_20px_50px_rgba(14,58,48,0.08)] overflow-hidden">
          <div className="h-1.5 bg-gradient-to-r from-[#0E3A30] via-[#B68D40] to-[#0E3A30]" />
          <div className="p-6 sm:p-8 space-y-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0E3A30]/8 text-[#0E3A30] text-[11px] font-semibold uppercase tracking-[0.16em]">
                <Lock className="w-3 h-3" />
                {copy.studioBadge}
              </div>
              <h1 className="font-royal text-3xl sm:text-4xl font-semibold text-stone-900 leading-tight">
                {copy.loginTitle}
              </h1>
              <p className="text-sm text-stone-600 leading-relaxed">
                {copy.loginSubtitle}
              </p>
            </div>

            {!configured && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>{copy.notConfiguredWarning}</span>
              </div>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800 flex items-start gap-2.5"
              >
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="admin-secret-input"
                  className="block text-xs font-semibold uppercase tracking-wider text-stone-700"
                >
                  {copy.secretLabel}
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="admin-secret-input"
                    type={showSecret ? "text" : "password"}
                    value={secret}
                    onChange={(e) => setSecret(e.target.value)}
                    placeholder={copy.secretPlaceholder}
                    autoComplete="current-password"
                    autoFocus
                    required
                    disabled={!configured || submitting}
                    className="w-full rounded-xl border border-stone-300 bg-stone-50/50 pl-10 pr-11 py-3 text-sm text-stone-900 placeholder:text-stone-400 focus:bg-white focus:border-[#0E3A30] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0E3A30]/20 disabled:opacity-60"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSecret((prev) => !prev)}
                    aria-label={showSecret ? "Hide secret" : "Show secret"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-100"
                  >
                    {showSecret ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={!configured || submitting || !secret.trim()}
                className="w-full rounded-xl bg-[#0E3A30] text-white py-3 px-4 text-sm font-semibold tracking-wide hover:bg-[#144D41] transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {submitting ? copy.loginLoading : copy.loginSubmit}
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
