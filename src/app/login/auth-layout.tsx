import Image from "next/image";
import { Sparkles } from "lucide-react";
import type { ReactNode } from "react";
import styles from "./auth-layout.module.css";

type AuthLayoutProps = {
  children: ReactNode;
  eyebrow?: string;
  title?: string;
  description?: string;
  notice?: { kind: "success" | "info"; text: string };
  footer?: ReactNode;
};

export function AuthLayout({
  children,
  eyebrow = "SHL HRM",
  title = "Sign in",
  description = "Sign in with your SHL work email.",
  notice,
  footer,
}: AuthLayoutProps) {
  return (
    <main className={styles.shell}>
      <section
        aria-label="Social House Learning"
        className={styles.brand}
      >
        <div className={styles.brandTop}>
          <span className={styles.brandLogoFrame}>
            <Image
              src="/shl-brand.png"
              alt="SHL · Social House Learning"
              width={302}
              height={84}
              priority
              className={styles.brandLogo}
            />
          </span>
          <span className={styles.brandPill}>SHL HRM</span>
        </div>

        <div className={styles.brandIntro}>
          <p className={styles.brandKicker}>
            <Sparkles aria-hidden="true" size={15} strokeWidth={1.8} />
            People make progress
          </p>
          <h2>Make room for better work.</h2>
          <p>A thoughtful workspace for the people behind the work.</p>
        </div>

        <div aria-hidden="true" className={styles.brandArt}>
          <span className={styles.artOrbit}>
            <i />
            <i />
          </span>
          <div className={styles.artCard}>
            <span className={styles.artCardLabel}>
              <i />
              People, supported
            </span>
            <strong>Good work grows together.</strong>
            <span className={styles.artLines}>
              <i />
              <i />
              <i />
            </span>
          </div>
          <span className={styles.artNote}>Care · Clarity · Growth</span>
        </div>

        <p className={styles.brandFooter}>Social House Learning <span>·</span> HRM</p>
      </section>

      <section
        aria-labelledby="auth-title"
        className={styles.content}
      >
        <div className={styles.card}>
          <div className={styles.eyebrow}>
            <span aria-hidden="true" />
            <p>{eyebrow}</p>
          </div>
          <h1 id="auth-title">{title}</h1>
          <p>{description}</p>

          {notice && (
            <div
              role="status"
              className={`mt-6 rounded-lg border px-4 py-3 text-sm leading-5 ${
                notice.kind === "success"
                  ? "border-[#d3dfd0] bg-[#f4f8f2] text-[#456346]"
                  : "border-[#e2d9bf] bg-[#fffaf0] text-[#705a2d]"
              }`}
            >
              {notice.text}
            </div>
          )}

          {children}

          {footer && (
            <div className="mt-8 border-t border-[#dedcd5] pt-5 sm:mt-10">
              <div className="text-xs leading-5 text-[#777770]">{footer}</div>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
