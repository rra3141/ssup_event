"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, Mail, AlertCircle, Loader2, ArrowLeft } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/admin";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const configured = isSupabaseConfigured();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!configured) {
      setError(
        "Supabase environment variables are not configured yet. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local."
      );
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const supabase = createClient();
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (authError) {
        setError("Invalid administrator email or password.");
        setLoading(false);
        return;
      }

      // Confirm user holds an authorized staff role in `admins`
      const verifyRes = await fetch("/api/admin/overview", { cache: "no-store" });
      if (!verifyRes.ok) {
        await supabase.auth.signOut();
        setError(
          "Your account is authenticated but not authorized as SSUP admin or reception staff."
        );
        setLoading(false);
        return;
      }

      router.push(nextPath.startsWith("/admin") ? nextPath : "/admin");
      router.refresh();
    } catch {
      setError("Authentication failed. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-navy flex flex-col justify-center items-center px-4 py-12">
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-ticket border border-gold/40">
        <div className="sudan-accent-bar" aria-hidden>
          <span />
          <span />
          <span />
          <span />
        </div>

        <div className="bg-navy-dark text-white px-6 py-8 text-center border-b-2 border-gold">
          <div className="inline-flex rounded-full bg-white p-2 shadow-md mb-4">
            <BrandLogo size="lg" variant="light" />
          </div>
          <h1 className="font-serif text-xl font-bold tracking-wide">
            SSUP Staff Portal
          </h1>
          <p className="mt-1 text-xs text-gold-light uppercase tracking-widest">
            Admin Dashboard & QR Check-in
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-4">
          {!configured && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
              <span>
                Supabase is not connected yet. Add credentials in{" "}
                <code className="font-mono">.env.local</code> and create your
                admin account (see README.md).
              </span>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-navy mb-1.5">
              Authorized Email
            </label>
            <div className="relative">
              <Mail className="h-4 w-4 text-navy/40 absolute start-3 top-3" />
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@ssup.org"
                className="w-full rounded-xl border border-ivory-line bg-ivory/40 ps-10 pe-3 py-2.5 text-sm text-navy focus:border-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-navy/10"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-navy mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="h-4 w-4 text-navy/40 absolute start-3 top-3" />
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-ivory-line bg-ivory/40 ps-10 pe-3 py-2.5 text-sm text-navy focus:border-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-navy/10"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-navy px-5 py-3 text-sm font-bold text-white hover:bg-navy-light disabled:opacity-60 shadow-sm mt-2"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Signing in...</span>
              </>
            ) : (
              <span>Sign In to Dashboard</span>
            )}
          </button>

          <Link
            href="/"
            className="flex items-center justify-center gap-1.5 pt-2 text-xs font-semibold text-navy/70 hover:text-navy"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Public Event Website</span>
          </Link>
        </form>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-navy flex items-center justify-center text-white">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
