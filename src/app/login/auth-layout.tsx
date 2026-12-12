import Image from "next/image";
import type { ReactNode } from "react";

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
  description = "Choose your portal and enter your account details.",
  notice,
  footer,
}: AuthLayoutProps) {
  return (
    <main className="min-h-dvh bg-[#f7f6f2] text-[#20211f] lg:grid lg:grid-cols-[minmax(360px,0.86fr)_minmax(480px,1.14fr)]">
      <section className="flex min-h-[112px] items-center justify-between gap-5 bg-[#090d12] px-6 py-5 sm:px-10 lg:min-h-dvh lg:flex-col lg:items-start lg:px-14 lg:py-12 xl:px-16">
        <Image
          src="/shl-brand.png"
          alt="SHL · Social House Learning"
          width={302}
          height={84}
          priority
          className="h-auto w-[180px] sm:w-[210px] lg:w-[230px]"
        />
        <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#c2bcae] lg:hidden">
          HRM
        </span>

        <div className="hidden max-w-[420px] lg:block">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#c2a86d]">
            Social House Learning
          </p>
          <h2 className="mt-5 font-serif text-[clamp(2.8rem,4.2vw,4.2rem)] leading-[1.04] tracking-[-0.035em] text-[#f2efe7]">
            People operations
          </h2>
          <div className="mt-7 h-px w-12 bg-[#c2a86d]/75" />
          <p className="mt-4 text-sm leading-6 text-[#aaa9a3]">
            The SHL Human Resources workspace.
          </p>
        </div>

        <p className="hidden text-xs text-[#858781] lg:block">
          Social House Learning · HRM
        </p>
      </section>

      <section className="flex min-h-[calc(100dvh_-_112px)] items-center justify-center px-6 py-12 sm:px-10 sm:py-16 lg:min-h-dvh lg:px-14 lg:py-14 xl:px-20">
        <div className="w-full max-w-[390px]">
          <div className="mb-7 flex items-center gap-3">
            <span aria-hidden="true" className="h-px w-7 bg-[#a98e54]" />
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#79776f]">
              {eyebrow}
            </p>
          </div>
          <h1 className="text-[32px] font-semibold leading-tight tracking-[-0.035em] text-[#1e2222] sm:text-[36px]">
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
            <div className="mt-10 border-t border-[#dedcd5] pt-5">
              <div className="text-xs leading-5 text-[#777770]">{footer}</div>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
