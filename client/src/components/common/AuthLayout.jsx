import { TrendingUp } from "lucide-react";
import { Link } from "react-router-dom";

export default function AuthLayout({ children }) {
  return (
    <main className="auth-page">
      <div className="auth-glow auth-glow--teal" aria-hidden="true" />
      <div className="auth-glow auth-glow--violet" aria-hidden="true" />

      <div className="auth-layout">
        <section className="auth-story" aria-label="Expensio">
          <Link to="/" className="auth-brand">
            <span className="auth-brand-mark">
              <TrendingUp aria-hidden="true" />
            </span>
            <span>
              <strong>EXPENSIO</strong>
              <small>SMART FINANCE</small>
            </span>
          </Link>

          <div className="auth-story-copy">
            <span className="auth-eyebrow">YOUR MONEY, IN FOCUS</span>
            <h1>
              Spend with clarity.
              <br />
              <span>Grow with intention.</span>
            </h1>
            <p>
              A calmer way to understand your spending, build healthy habits, and make
              every financial decision count.
            </p>
          </div>

          <div className="auth-art" aria-hidden="true">
            <div className="auth-art-orbit auth-art-orbit--one" />
            <div className="auth-art-orbit auth-art-orbit--two" />
            <svg viewBox="0 0 640 260" role="presentation">
              <defs>
                <linearGradient id="expensio-flow" x1="0" x2="1" y1="0" y2="1">
                  <stop offset="0%" stopColor="#00d6c5" />
                  <stop offset="52%" stopColor="#8067ff" />
                  <stop offset="100%" stopColor="#d66bff" />
                </linearGradient>
              </defs>
              <path
                d="M-20 186C66 182 74 75 159 88s92 117 178 101 91-116 168-119 93 47 155 18"
                fill="none"
                stroke="url(#expensio-flow)"
                strokeLinecap="round"
                strokeWidth="3"
              />
              <path
                d="M-20 214C74 204 90 125 169 135s91 79 168 65 101-83 169-88 88 34 154 12"
                fill="none"
                stroke="url(#expensio-flow)"
                strokeLinecap="round"
                strokeOpacity=".35"
                strokeWidth="1.5"
              />
            </svg>
          </div>

          <p className="auth-story-foot">A clear view of your financial life.</p>
        </section>

        <section className="auth-content">{children}</section>
      </div>
    </main>
  );
}
