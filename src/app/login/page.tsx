import type { Metadata } from "next";
import Link from "next/link";
import LoginForm from "@/components/login/LoginForm";
import "@/styles/login.css";

export const metadata: Metadata = {
  title: "Login",
  description: "Sign in to manage Charlie Travels & Cargo blog posts and SEO.",
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return (
    <main className="login-page" id="main-content">
      <div className="login-shell">
        <section className="login-story" aria-label="Charlie Travels & Cargo">
          <div className="login-story-top">
            <span className="login-brand-mark" aria-hidden="true">
              <i className="bi bi-compass-fill" />
            </span>
            <span className="login-brand-name">
              CHARLIE <small>TRAVELS &amp; CARGO</small>
            </span>
          </div>
          <div className="login-story-copy">
            <span className="login-kicker">YOUR CONTENT, IN ONE PLACE</span>
            <h1>Good to have you back.</h1>
            <p>Sign in to write blog posts and manage your search engine presence.</p>
          </div>
          <div className="login-story-note">
            <i className="bi bi-shield-check" aria-hidden="true" />
            <span>Your workspace for blog content and SEO management.</span>
          </div>
          <span className="login-decoration login-decoration-one" aria-hidden="true" />
          <span className="login-decoration login-decoration-two" aria-hidden="true" />
        </section>

        <section className="login-form-panel" aria-labelledby="login-title">
          <div className="login-form-heading">
            <span className="login-form-icon" aria-hidden="true">
              <i className="bi bi-person" />
            </span>
            <span className="login-kicker">ADMIN ACCESS</span>
            <h2 id="login-title">Sign in</h2>
            <p>Enter your account details to continue.</p>
          </div>
          <LoginForm />
          <div className="login-help">
            <span>Need help signing in?</span>
            <a href="tel:+919599412941">Call +91 95994 12941</a>
          </div>
          <Link className="login-home-link" href="/">
            <i className="bi bi-arrow-left" aria-hidden="true" /> Back to home
          </Link>
        </section>
      </div>
    </main>
  );
}
