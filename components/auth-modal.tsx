"use client";

import { TurnstileWidget } from "@/components/turnstile-widget";
import { PASSWORD_MIN_LENGTH } from "@/lib/constants";
import { useEffect, useState } from "react";

type AuthModalProps = {
  isOpen: boolean;
  tab: "signup" | "login";
  nextUsername: string | null;
  onClose: () => void;
  onTabChange: (tab: "signup" | "login") => void;
  onSuccess: (payload: { user: { id: string; username: string }; unreadCount?: number }) => void;
};

export function AuthModal({ isOpen, tab, nextUsername, onClose, onTabChange, onSuccess }: AuthModalProps) {
  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";
  const [signupPassword, setSignupPassword] = useState("");
  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [signupTurnstileToken, setSignupTurnstileToken] = useState("");
  const [signupTurnstileResetKey, setSignupTurnstileResetKey] = useState(0);
  const [loginTurnstileToken, setLoginTurnstileToken] = useState("");
  const [loginTurnstileResetKey, setLoginTurnstileResetKey] = useState(0);

  useEffect(() => {
    if (!isOpen || tab !== "signup") {
      setSignupTurnstileToken("");
      setSignupTurnstileResetKey((current) => current + 1);
    }
    if (!isOpen || tab !== "login") {
      setLoginTurnstileToken("");
      setLoginTurnstileResetKey((current) => current + 1);
    }
  }, [isOpen, tab]);

  if (!isOpen) {
    return null;
  }

  async function handleSignup(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!signupTurnstileToken) {
      setError("please complete verification");
      return;
    }

    setLoading(true);
    setError(null);

    const response = await fetch("/api/auth/signup", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        password: signupPassword,
        turnstileToken: signupTurnstileToken,
      }),
    });

    const payload = (await response.json().catch(() => null)) as
      | { user: { id: string; username: string }; unreadCount?: number; error?: string }
      | null;

    setLoading(false);

    if (!response.ok || !payload?.user) {
      setSignupTurnstileToken("");
      setSignupTurnstileResetKey((current) => current + 1);
      setError(payload?.error ?? "signup failed");
      return;
    }

    setSignupPassword("");
    setSignupTurnstileToken("");
    setError(null);
    onSuccess(payload);
  }

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!loginTurnstileToken) {
      setError("please complete verification");
      return;
    }

    setLoading(true);
    setError(null);

    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        username: loginUsername,
        password: loginPassword,
        turnstileToken: loginTurnstileToken,
      }),
    });

    const payload = (await response.json().catch(() => null)) as
      | { user: { id: string; username: string }; unreadCount?: number; error?: string }
      | null;

    setLoading(false);

    if (!response.ok || !payload?.user) {
      setLoginTurnstileToken("");
      setLoginTurnstileResetKey((current) => current + 1);
      setError(payload?.error ?? "login failed");
      return;
    }

    setLoginPassword("");
    setLoginTurnstileToken("");
    setError(null);
    onSuccess(payload);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-4 backdrop-blur-sm">
      <div className="w-full max-w-xl rounded-[2rem] border border-[--line] bg-[--card] p-6 shadow-[0_32px_80px_rgba(15,23,42,0.28)]">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[--muted]">IITSocial</p>
            <h2 className="font-display text-3xl text-[--foreground]">{tab === "signup" ? "Sign Up" : "Login"}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[--line] px-3 py-1 text-sm font-semibold text-[--muted] transition hover:border-[--gold] hover:text-[--foreground]"
          >
            X
          </button>
        </div>

        <div className="mb-6 inline-flex rounded-full border border-[--line] bg-white/75 p-1">
          {(["signup", "login"] as const).map((currentTab) => (
            <button
              key={currentTab}
              type="button"
              onClick={() => {
                setError(null);
                onTabChange(currentTab);
              }}
              className={`rounded-full px-5 py-2 text-sm font-semibold transition ${
                tab === currentTab
                  ? "border border-[--gold] bg-[--gold] text-black shadow-[0_12px_24px_rgba(201,168,94,0.24)]"
                  : "text-[--muted] hover:text-[--foreground]"
              }`}
            >
              {currentTab === "signup" ? "Sign Up" : "Login"}
            </button>
          ))}
        </div>

        {tab === "signup" ? (
          <form className="space-y-4" onSubmit={handleSignup}>
            <div className="rounded-[1.5rem] border border-[--line] bg-white/90 p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[--muted]">Your username</p>
              <p className="mt-2 text-2xl font-semibold text-[--foreground]">{nextUsername ?? "loading..."}</p>
            </div>
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-[--foreground]">Password</span>
              <input
                type="text"
                minLength={PASSWORD_MIN_LENGTH}
                value={signupPassword}
                onChange={(event) => setSignupPassword(event.target.value)}
                className="w-full rounded-[1.25rem] border border-[--line] bg-white px-4 py-3 text-[--foreground] outline-none transition focus:border-[--gold]"
                placeholder="enter password"
              />
            </label>
            <p className="text-xs leading-6 text-[--muted]">
              this is a complely anonymous platform, so please remember your password, cos in case you forget, you wont
              be able to access this account and will just have to make a new one
            </p>
            {turnstileSiteKey ? (
              <div className="rounded-[1.5rem] border border-[--line] bg-white/90 p-4">
                <TurnstileWidget
                  action="signup"
                  resetKey={signupTurnstileResetKey}
                  onTokenChange={(token) => {
                    setSignupTurnstileToken(token);
                    setError((current) => (current === "please complete verification" ? null : current));
                  }}
                />
              </div>
            ) : (
              <p className="text-sm font-medium text-rose-700">signup verification is not configured</p>
            )}
            {error ? <p className="text-sm font-medium text-rose-700">{error}</p> : null}
            <button
              type="submit"
              disabled={loading || !signupTurnstileToken || !turnstileSiteKey}
              className="w-full rounded-[1.25rem] border border-[--gold] bg-[--gold] px-4 py-3 text-sm font-semibold uppercase tracking-[0.18em] text-black shadow-[0_14px_28px_rgba(201,168,94,0.24)] transition hover:bg-[#d8b46a] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "creating..." : "create anonymous account"}
            </button>
          </form>
        ) : (
          <form className="space-y-4" onSubmit={handleLogin}>
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-[--foreground]">Username</span>
              <input
                type="text"
                value={loginUsername}
                onChange={(event) => setLoginUsername(event.target.value)}
                className="w-full rounded-[1.25rem] border border-[--line] bg-white px-4 py-3 text-[--foreground] outline-none transition focus:border-[--gold]"
                placeholder="user124"
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-[--foreground]">Password</span>
              <input
                type="text"
                value={loginPassword}
                onChange={(event) => setLoginPassword(event.target.value)}
                className="w-full rounded-[1.25rem] border border-[--line] bg-white px-4 py-3 text-[--foreground] outline-none transition focus:border-[--gold]"
                placeholder="enter password"
              />
            </label>
            {turnstileSiteKey ? (
              <div className="rounded-[1.5rem] border border-[--line] bg-white/90 p-4">
                <TurnstileWidget
                  action="login"
                  resetKey={loginTurnstileResetKey}
                  onTokenChange={(token) => {
                    setLoginTurnstileToken(token);
                    setError((current) => (current === "please complete verification" ? null : current));
                  }}
                />
              </div>
            ) : (
              <p className="text-sm font-medium text-rose-700">login verification is not configured</p>
            )}
            {error ? <p className="text-sm font-medium text-rose-700">{error}</p> : null}
            <button
              type="submit"
              disabled={loading || !loginTurnstileToken || !turnstileSiteKey}
              className="w-full rounded-[1.25rem] border border-[--gold] bg-[--gold] px-4 py-3 text-sm font-semibold uppercase tracking-[0.18em] text-black shadow-[0_14px_28px_rgba(201,168,94,0.24)] transition hover:bg-[#d8b46a] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "logging in..." : "login"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
