
"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";

export default function AuthGate({ children }: { children: ReactNode }) {
  const [authenticated, setAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch("/api/boutique-auth")
      .then((res) => res.json())
      .then((data) => setAuthenticated(data.authenticated === true))
      .catch(() => setMessage("Unable to connect. Please refresh."))
      .finally(() => setLoading(false));
  }, []);

  async function handleLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/boutique-auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "login", password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setMessage(data.error || "Incorrect password.");
        return;
      }

      setAuthenticated(true);
      setPassword("");
    } catch {
      setMessage("Unable to connect. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogout() {
    try {
      await fetch("/api/boutique-auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "logout" }),
      });

      setAuthenticated(false);
      setPassword("");
      setMessage("");
    } catch {
      setMessage("Logout failed. Please try again.");
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F2F8] text-[#493765]">
        Loading...
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F2F8] p-4">
        <div className="w-full max-w-md rounded-2xl border border-[#E9DCEB] bg-white p-6 shadow-lg sm:p-8">
          <div className="mb-8 text-center">
            <h1 className="text-3xl font-bold text-[#493765]">KRISHA</h1>
            <p className="mt-1 text-xs tracking-[3px] text-[#A855C7]">
              DESIGNER BOUTIQUE
            </p>
            <p className="mt-2 text-sm text-[#927E9D]">by Pavani</p>
          </div>

          <h2 className="mb-2 text-center text-2xl font-bold text-[#30203D]">
            Welcome Back!
          </h2>

          <p className="mb-6 text-center text-sm text-[#927E9D]">
            Enter your boutique password to continue.
          </p>

          <form onSubmit={handleLogin} autoComplete="off" className="space-y-4">
            <div>
              <label className="mb-2 block text-sm font-medium text-[#493765]">
                Password
              </label>

              <input
                type="password"
                name="boutique-password-entry"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="new-password"
                autoCorrect="off"
                spellCheck={false}
                className="w-full rounded-xl border border-[#E7DCEB] p-3 text-[#30203D] outline-none placeholder:text-gray-400 focus:border-[#9850A5]"
              />
            </div>

            {message && (
              <p className="break-words rounded-lg bg-[#F7F2F8] p-3 text-sm text-[#704080]">
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-gradient-to-r from-[#704080] to-[#A64EAD] p-3 font-semibold text-white disabled:opacity-60"
            >
              {submitting ? "Please wait..." : "Login"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-end gap-3 border-b border-[#E9DCEB] bg-white px-4 py-3">
        <span className="text-xs text-[#704080]">KRISHA Boutique</span>
        <button
          onClick={handleLogout}
          className="rounded-lg bg-[#FCE1E8] px-4 py-2 text-sm font-semibold text-[#A13F67]"
        >
          Logout
        </button>
      </div>
      {children}
    </div>
  );
}
