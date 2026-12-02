"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export const demoSessionKey = "charlie-demo-admin";

export default function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "")
      .trim()
      .toLowerCase();
    const password = String(formData.get("password") ?? "");

    if (email !== "admin@gmail.com" || password !== "password") {
      setError("Email or password is incorrect. Use the testing credentials below.");
      return;
    }

    sessionStorage.setItem(demoSessionKey, "true");
    router.push("/dashboard");
  }

  return (
    <>
      <form className="login-form" onSubmit={handleSubmit}>
        <label htmlFor="login-email">Email address</label>
        <div className="login-input-wrap">
          <i className="bi bi-envelope" aria-hidden="true" />
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="username"
            placeholder="you@example.com"
            required
          />
        </div>
        <div className="login-password-label">
          <label htmlFor="login-password">Password</label>
          <a href="mailto:Charlietravels1@gmail.com?subject=Password%20help">Need help?</a>
        </div>
        <div className="login-input-wrap">
          <i className="bi bi-lock" aria-hidden="true" />
          <input
            id="login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            required
          />
        </div>
        {error ? (
          <p className="login-error" role="alert">
            {error}
          </p>
        ) : null}
        <button className="login-submit" type="submit">
          Sign in <i className="bi bi-arrow-right" aria-hidden="true" />
        </button>
      </form>
      <aside className="login-demo-credentials" aria-label="Testing credentials">
        <i className="bi bi-info-circle" aria-hidden="true" />
        <div>
          <strong>Use these credentials for testing</strong>
          <span>Email: admin@gmail.com</span>
          <span>Password: password</span>
        </div>
      </aside>
    </>
  );
}
