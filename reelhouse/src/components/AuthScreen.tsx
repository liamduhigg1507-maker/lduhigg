"use client";

import { useState, type FormEvent } from "react";
import { cx } from "@/lib/format";
import { signIn, signUp } from "@/lib/store";
import { Logo } from "./Logo";

/** Sign in / create account. Accounts hold profiles, watchlists and watch history. */
export function AuthScreen() {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (mode === "signin") await signIn(email, password);
      else await signUp(email, password);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden">
      {/* Backdrop: a collage of stills from the catalogue */}
      <div aria-hidden className="absolute inset-0 grid grid-cols-3 gap-1 opacity-40 sm:grid-cols-4">
        {["charade", "nosferatu", "sintel", "his-girl-friday", "cosmos-laundromat", "the-general", "night-of-the-living-dead", "caminandes"].map((id) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={id} src={`/stills/${id}.jpg`} alt="" className="h-full min-h-[25vh] w-full object-cover grayscale-[30%]" />
        ))}
      </div>
      <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/60 to-black/90" />
      <header className="relative px-[4%] py-6">
        <Logo />
      </header>
      <main className="relative flex flex-1 items-center justify-center px-4 pb-16">
        <form onSubmit={submit} className="w-full max-w-md rounded-md bg-black/75 px-8 py-10 sm:px-14 sm:py-12">
          <h1 className="text-3xl font-bold">{mode === "signin" ? "Sign In" : "Create your account"}</h1>
          <p className="mt-2 text-sm text-white/60">
            Free classic films, documentaries, animation and series, all legally streamable.
          </p>
          <div className="mt-7 space-y-4">
            <label className="block">
              <span className="sr-only">Email</span>
              <input
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                className="w-full rounded bg-[#333] px-4 py-3.5 outline-none placeholder:text-white/50 focus:bg-[#454545] focus:ring-2 focus:ring-white/60"
              />
            </label>
            <label className="block">
              <span className="sr-only">Password</span>
              <input
                type="password"
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === "signin" ? "Password" : "Password (8+ characters)"}
                className="w-full rounded bg-[#333] px-4 py-3.5 outline-none placeholder:text-white/50 focus:bg-[#454545] focus:ring-2 focus:ring-white/60"
              />
            </label>
          </div>
          {error && (
            <p role="alert" className="mt-4 rounded bg-[#e87c03] px-4 py-2.5 text-sm text-white">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={busy}
            className={cx("mt-7 w-full rounded bg-[var(--color-ember)] py-3 font-semibold transition hover:brightness-110", busy && "opacity-60")}
          >
            {busy ? "Please wait…" : mode === "signin" ? "Sign In" : "Create account"}
          </button>
          <p className="mt-8 text-white/60">
            {mode === "signin" ? "New to Reelhouse? " : "Already have an account? "}
            <button
              type="button"
              onClick={() => {
                setMode(mode === "signin" ? "signup" : "signin");
                setError(null);
              }}
              className="font-medium text-white hover:underline"
            >
              {mode === "signin" ? "Create an account." : "Sign in."}
            </button>
          </p>
        </form>
      </main>
    </div>
  );
}
