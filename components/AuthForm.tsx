"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { authClient } from "@/lib/auth-client";

type Mode = "sign-in" | "sign-up";

function callbackPath(next: string | null): string {
  if (next && next.startsWith("/") && !next.startsWith("//")) return next;
  return "/";
}

export default function AuthForm({ mode }: { mode: Mode }) {
  const searchParams = useSearchParams();
  const callbackURL = callbackPath(searchParams.get("next"));
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const isSignUp = mode === "sign-up";

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (isSignUp && name.trim().length === 0) {
      setError("Enter your name.");
      return;
    }
    if (!email.includes("@")) {
      setError("Enter a valid email.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setPending(true);
    const result = isSignUp
      ? await authClient.signUp.email({
          name: name.trim(),
          email,
          password,
          callbackURL,
        })
      : await authClient.signIn.email({
          email,
          password,
          callbackURL,
        });
    setPending(false);

    if (result.error) {
      setError(result.error.message ?? "Could not sign in.");
      return;
    }
    window.location.assign(callbackURL);
  }

  return (
    <div className="w-full max-w-sm rounded-xl border border-white/70 bg-white p-8 shadow-lg">
      <h1 className="text-2xl font-bold text-gray-800">
        {isSignUp ? "Create an account" : "Sign in"}
      </h1>
      <p className="mt-1 text-sm text-gray-600">
        {isSignUp
          ? "Save transcriptions to your own account."
          : "Use your email and password to continue."}
      </p>

      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        {isSignUp && (
          <label className="block text-sm font-medium text-gray-700">
            Name
            <input
              name="name"
              type="text"
              autoComplete="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 focus-visible:border-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-200"
              placeholder="Ada Lovelace"
            />
          </label>
        )}
        <label className="block text-sm font-medium text-gray-700">
          Email
          <input
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 focus-visible:border-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-200"
            placeholder="ada@example.com"
          />
        </label>
        <label className="block text-sm font-medium text-gray-700">
          Password
          <span className="mt-1 flex gap-2">
            <input
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete={isSignUp ? "new-password" : "current-password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 focus-visible:border-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-200"
              placeholder="••••••••"
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="shrink-0 rounded-lg border border-gray-300 px-3 text-sm text-gray-700 hover:bg-gray-50"
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </span>
        </label>
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-lg bg-indigo-600 py-2.5 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          {pending ? "Please wait..." : isSignUp ? "Create account" : "Sign in"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-gray-600">
        {isSignUp ? (
          <>
            Already have an account?{" "}
            <Link href="/sign-in" className="font-medium text-indigo-700 hover:underline">
              Sign in
            </Link>
          </>
        ) : (
          <>
            No account yet?{" "}
            <Link href="/sign-up" className="font-medium text-indigo-700 hover:underline">
              Create one
            </Link>
          </>
        )}
      </p>
    </div>
  );
}
