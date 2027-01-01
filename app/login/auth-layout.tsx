import Image from "next/image";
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
        <Image
          src="/shl-brand.png"
          alt="SHL · Social House Learning"
          width={302}
          height={84}
          priority
          className={styles.brandLogo}
        />
        <span className={`${styles.mobileLabel} text-[11px] font-medium uppercase tracking-[0.16em] text-[#c2bcae]`}>
          HRM
        </span>

        <div className={styles.brandIntro}>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#c2a86d]">
            Social House Learning
          </p>
          <h2 className="mt-5 font-serif text-[clamp(1.75rem,4.2vw,4.2rem)] leading-[1.04] tracking-[-0.035em] text-[#f2efe7]">
            People operations
          </h2>
          <div className="mt-7 h-px w-12 bg-[#c2a86d]/75" />
          <p className="mt-4 text-sm leading-6 text-[#aaa9a3]">
            The SHL Human Resources workspace.
          </p>
        </div>

        <p className={`${styles.brandFooter} text-xs text-[#858781]`}>
          Social House Learning · HRM
        </p>
      </section>

      <section
        aria-labelledby="auth-title"
        className={styles.content}
      >
        <div className={`${styles.card} rounded-2xl border border-[#e8e5dd] bg-white shadow-[0_20px_56px_-40px_rgba(9,13,18,0.38)]`}>
          <div className={`${styles.eyebrow} mb-5 flex items-center gap-3`}>
            <span aria-hidden="true" className="h-px w-7 bg-[#a98e54]" />
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#79776f]">
              {eyebrow}
            </p>
          </div>
          <h1
            className="text-[32px] font-semibold leading-tight tracking-[-0.035em] text-[#1e2222] sm:text-[36px]"
            id="auth-title"
          >
            {title}
          </h1>
          <p className="mt-2 max-w-[360px] text-sm leading-6 text-[#6f706b]">
            {description}
          </p>

          {notice && (
            <div
              role="status"
              className={`mt-6 rounded-md border px-4 py-3 text-sm leading-5 ${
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
