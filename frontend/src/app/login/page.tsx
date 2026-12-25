"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { signIn } from "@/lib/auth";
import Logo from "@/../public/MealilthicLogoWhite.svg";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await signIn(email, password);
      router.push("/dashboard");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Invalid email or password");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground font-sans">
      <link
        href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap"
        rel="stylesheet"
      />
      <style
        dangerouslySetInnerHTML={{
          __html: `
        .material-symbols-outlined {
            font-variation-settings: 'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24;
        }
        .editorial-shadow {
            box-shadow: 0 12px 40px rgba(0, 32, 24, 0.08);
        }
        .btn-inner-glow {
            box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.2);
        }
      `,
        }}
      />
      <main className="flex-grow flex items-center justify-center p-4 md:p-8">
        <div className="relative w-full max-w-5xl grid md:grid-cols-2 bg-card rounded-2xl overflow-hidden editorial-shadow border border-border">
          {/* Left Side: Editorial Branding */}
          <div className="hidden md:flex flex-col justify-between p-12 bg-primary text-primary-foreground">
            <div>
              <Link href="/">
                <Image src={Logo} alt="Logo" width={200} />
              </Link>

              <h1 className="font-poppins text-4xl lg:text-5xl font-bold leading-tight tracking-tight my-6">
                Precision nutrition <br />
                for clinical results.
              </h1>
              <p className="text-primary-foreground/80 text-lg max-w-md opacity-90 leading-relaxed">
                Guideline-based meal planning tailored to your profile and health goals.
              </p>
            </div>

          </div>
          {/* Right Side: Login Form */}
          <div className="p-6 md:p-10 flex flex-col justify-center bg-card">
            <div className="mb-8">
              <h2 className="font-poppins text-3xl font-bold text-foreground mb-2">
                Welcome Back
              </h2>
              <p className="text-muted-foreground font-medium">
                Sign in to your nutrition plan.
              </p>
            </div>

            {error && (
              <div className="bg-destructive/10 text-destructive p-3 rounded-xl text-sm font-medium mb-6 border border-destructive/20">
                {error}
              </div>
            )}

            <form className="space-y-6" onSubmit={handleSubmit}>
              <div className="space-y-1.5">
                <label
                  className="text-[0.6875rem] font-bold tracking-widest uppercase text-muted-foreground"
                  htmlFor="email"
                >
                  Email Address
                </label>
                <div className="relative">
                  <input
                    className="w-full px-4 py-3.5 bg-background border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-transparent text-foreground placeholder:text-muted-foreground/60 transition-all outline-none"
                    id="email"
                    placeholder="name@example.com"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  className="text-[0.6875rem] font-bold tracking-widest uppercase text-muted-foreground"
                  htmlFor="password"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    className="w-full px-4 py-3.5 bg-background border border-border rounded-xl focus:ring-2 focus:ring-ring focus:border-transparent text-foreground placeholder:text-muted-foreground/60 transition-all outline-none"
                    id="password"
                    placeholder="••••••••"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="pt-4">
                <button
                  className="w-full bg-primary text-primary-foreground font-bold py-4 rounded-xl editorial-shadow btn-inner-glow hover:bg-primary/90 transition-colors flex items-center justify-center gap-2 group disabled:opacity-60"
                  type="submit"
                  disabled={loading}
                >
                  {loading ? "Signing In…" : "Sign In"}
                  {!loading && (
                    <span className="material-symbols-outlined text-xl group-hover:translate-x-1 transition-transform">
                      arrow_forward
                    </span>
                  )}
                </button>
              </div>
            </form>
            <div className="mt-10 pt-8 border-t border-border/50">
              <p className="text-sm text-center text-muted-foreground">
                Don&apos;t have an account?{" "}
                <Link
                  className="text-primary font-semibold hover:underline decoration-2 underline-offset-4"
                  href="/signup"
                >
                  Sign up
                </Link>
              </p>
            </div>
            <div className="mt-8 flex justify-center">
              <Link
                href="/"
                className="inline-flex items-center text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
              >
                <span className="material-symbols-outlined text-[1rem] mr-1">
                  arrow_back
                </span>
                Back to Home
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
