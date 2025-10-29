import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { apiRequest, ApiError } from "../lib/api";
import { TagVaultLogo } from "@/components/Logo";
import BoxLoader from "@/components/ui/box-loader";

const CHANNELS = [
  { id: "sms", label: "SMS" },
  { id: "whatsapp", label: "WhatsApp" },
] as const;

const OTP_LENGTH = 6;

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [phone, setPhone] = useState("+91");
  const [channel, setChannel] = useState<typeof CHANNELS[number]["id"]>("whatsapp");
  const [otpSent, setOtpSent] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const validatePhone = () => phone.trim().match(/^\+[1-9]\d{6,14}$/);

  const handleStart = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!validatePhone()) {
      setError("Enter a valid E.164 phone number (e.g. +1234567890)");
      return;
    }
    try {
      setError(null);
      setLoading(true);
      await apiRequest("/auth/start", { method: "POST", data: { phone: phone.trim(), channel } });
      setOtpSent(true);
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Failed to start verification";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (event: React.FormEvent) => {
    event.preventDefault();
    if (code.trim().length < 4) {
      setError("Enter the code sent to your phone");
      return;
    }
    try {
      setError(null);
      setLoading(true);
      const result = await apiRequest<{
        token: string;
        user: { id: string; phone: string };
        expiresIn: number;
      }>("/auth/verify", { method: "POST", data: { phone: phone.trim(), code: code.trim(), channel } });
      login({ token: result.token, phone: result.user.phone, expiresIn: result.expiresIn ?? 900 });
      const redirect = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ?? "/";
      navigate(redirect, { replace: true });
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Verification failed";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!validatePhone()) {
      setError("Enter a valid phone number to resend");
      return;
    }
    try {
      setError(null);
      setLoading(true);
      await apiRequest("/auth/start", { method: "POST", data: { phone: phone.trim(), channel } });
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Failed to resend code";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-[#0d0d0d] via-[#050505] to-[#0b0b0b] px-4 py-16 text-slate-100">
      <div
        className="absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            "radial-gradient(circle at 20% 20%, rgba(255,255,255,0.08), transparent 45%), radial-gradient(circle at 80% 20%, rgba(160,160,160,0.08), transparent 40%), radial-gradient(circle at 50% 85%, rgba(120,120,120,0.12), transparent 35%)",
        }}
      />
      <div className="relative z-10 w-full max-w-lg rounded-3xl border border-[#1f1f1f] bg-[#111111]/85 p-10 shadow-[0_40px_90px_rgba(0,0,0,0.6)]">
        <div className="flex flex-col items-center gap-4 text-center">
          <TagVaultLogo withLabel />
          <p className="text-sm text-slate-400">Enter your phone number to receive a fresh one-time code.</p>
        </div>
        <div className="mt-8 space-y-6">
          {!otpSent ? (
            <form className="space-y-6" onSubmit={handleStart}>
              <div className="text-left">
                <label htmlFor="phone" className="block text-xs uppercase tracking-widest text-slate-400">
                  Phone Number
                </label>
                <input
                  id="phone"
                  type="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                className="mt-2 w-full rounded-xl border border-[#2d2d2d] bg-[#141414] px-4 py-3 text-sm text-[#f0f0f0] shadow-inner shadow-black/40 focus:border-[#5f5f5f] focus:outline-none focus:ring-2 focus:ring-[#6a6a6a]"
                placeholder="+1234567890"
                required
              />
              </div>
              <fieldset className="rounded-2xl border border-slate-800/80 bg-slate-950/60 p-4">
                <legend className="px-2 text-xs font-semibold uppercase tracking-widest text-slate-400">OTP Channel</legend>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  {CHANNELS.map((option) => (
                    <label
                      key={option.id}
                    className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm transition ${
                        channel === option.id
                          ? "border-[#5a5a5a] bg-[#1c1c1c] text-[#f5f5f5]"
                          : "border-[#2d2d2d] bg-[#111111] text-[#b0b0b0] hover:border-[#444444]"
                      }`}
                  >
                      <input
                        type="radio"
                        name="channel"
                        value={option.id}
                        checked={channel === option.id}
                        onChange={() => setChannel(option.id)}
                        className="accent-slate-500"
                      />
                      {option.label}
                    </label>
                  ))}
                </div>
              </fieldset>
              <button
                type="submit"
                className="w-full rounded-xl bg-[#f5f5f5] px-4 py-3 text-sm font-semibold text-[#111111] shadow-lg shadow-black/40 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
                disabled={loading}
              >
                {loading ? "Sending..." : "Send Code"}
              </button>
            </form>
          ) : (
            <form className="space-y-6" onSubmit={handleVerify}>
              <div className="text-left">
                <label htmlFor="code" className="block text-xs uppercase tracking-widest text-slate-400">
                  Verification Code
                </label>
                <input
                  id="code"
                  type="text"
                  inputMode="numeric"
                  value={code}
                  maxLength={OTP_LENGTH}
                  onChange={(event) => setCode(event.target.value.replace(/[^\d]/g, ""))}
                className="mt-2 w-full rounded-xl border border-[#2d2d2d] bg-[#141414] px-4 py-3 text-center text-lg tracking-[0.5em] text-[#f0f0f0] focus:border-[#5f5f5f] focus:outline-none focus:ring-2 focus:ring-[#6a6a6a]"
                placeholder="••••••"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-[#f5f5f5] px-4 py-3 text-sm font-semibold text-[#111111] shadow-lg shadow-black/40 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
              disabled={loading}
            >
              {loading ? "Verifying..." : "Verify"}
            </button>
            <button
              type="button"
              onClick={handleResend}
              className="w-full text-sm text-[#cfcfcf] underline-offset-4 transition hover:text-white"
              disabled={loading}
            >
              Resend Code
            </button>
            </form>
          )}
          {error && (
            <p className="rounded-xl border border-rose-500/60 bg-rose-500/10 px-3 py-2 text-sm text-rose-100">
              {error}
            </p>
          )}
        </div>
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center rounded-3xl bg-slate-950/70 backdrop-blur">
            <BoxLoader />
          </div>
        )}
      </div>
    </main>
  );
};
