"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
export default function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const data = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: data.get("email"), password: data.get("password") }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      router.replace("/dashboard/blogs");
      router.refresh();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not sign in.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="login-form" onSubmit={submit}>
      <label htmlFor="login-email">Email address</label>
      <div className="login-input-wrap">
        <i className="bi bi-envelope" />
        <input
          id="login-email"
          name="email"
          type="email"
          autoComplete="username"
          placeholder="you@example.com"
          required
          disabled={busy}
        />
      </div>
      <label htmlFor="login-password">Password</label>
      <div className="login-input-wrap">
        <i className="bi bi-lock" />
        <input
          id="login-password"
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          required
          disabled={busy}
        />
      </div>
      {error && (
        <p className="login-error" role="alert">
          {error}
        </p>
      )}
      <button className="login-submit" type="submit" disabled={busy}>
        {busy ? "Signing in..." : "Sign in"}
        <i className="bi bi-arrow-right" />
      </button>
    </form>
  );
}
