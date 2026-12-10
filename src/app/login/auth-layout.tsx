import Image from "next/image";
import { ArrowUpRight, Fingerprint, Sparkles } from "lucide-react";
import type { ReactNode } from "react";

type AuthLayoutProps = {
  eyebrow: string;
  title: string;
  description: string;
  notice?: { kind: "success" | "info"; text: string };
  children: ReactNode;
};

export function AuthLayout({
  eyebrow,
  title,
  description,
  notice,
  children,
}: AuthLayoutProps) {
  return (
    <main className="login-screen min-h-screen bg-[#f5f3ed] text-[#20211f] lg:grid lg:grid-cols-[minmax(400px,0.92fr)_minmax(500px,1.08fr)]">
      <section className="brand-panel relative isolate flex min-h-[260px] flex-col overflow-hidden bg-[#090d12] px-7 py-7 text-[#f1eee5] sm:min-h-[300px] sm:px-10 sm:py-9 lg:min-h-screen lg:px-14 lg:py-12 xl:px-[4.5rem]">
        <div
          aria-hidden="true"
          className="brand-grid pointer-events-none absolute inset-0 opacity-[0.16]"
        />
        <div
          aria-hidden="true"
          className="brand-orbit pointer-events-none absolute -bottom-[265px] -right-[190px] size-[550px] rounded-full border border-[#c2a86d]/20 lg:-bottom-[195px] lg:-right-[220px] lg:size-[680px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 right-0 h-px w-[75%] bg-gradient-to-l from-[#c2a86d]/40 to-transparent"
        />

        <a
          href="https://www.socialhouselearning.com/"
          target="_blank"
          rel="noreferrer"
          className="relative z-10 inline-flex w-fit rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#c2a86d]"
          aria-label="Social House Learning website"
        >
          <Image
            src="/shl-brand.png"
            alt="SHL · Social House Learning"
            width={302}
            height={84}
            priority
            className="h-auto w-[218px] sm:w-[244px] lg:w-[252px]"
          />
        </a>

        <div className="relative z-10 mt-auto hidden max-w-[490px] pb-16 pt-20 lg:block xl:pb-[4.5rem]">
          <div className="mb-7 flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#c8b47f]">
            <span className="h-px w-8 bg-[#c2a86d]" />
            People first. Always.
          </div>
          <h2 className="max-w-[470px] font-serif text-[clamp(3.2rem,5vw,5rem)] leading-[0.99] tracking-[-0.045em] text-[#f2efe7]">
            Make space for people to do their best work.
          </h2>
          <p className="mt-6 max-w-[405px] text-[15px] leading-7 text-[#aaa9a3]">
            A thoughtful place to support the people, moments, and work that move SHL forward.
          </p>
          <div className="mt-12 flex items-center gap-3 border-t border-white/10 pt-5 text-xs text-[#94958f]">
            <Sparkles aria-hidden="true" size={15} className="text-[#c2a86d]" />
            <span>People operations · Social House Learning</span>
          </div>
        </div>

        <div className="relative z-10 mt-auto flex items-center justify-between gap-4 pt-6 text-[11px] text-[#b7b4ac] lg:hidden">
          <span>People operations workspace</span>
          <span className="flex items-center gap-1.5 text-[#c8b47f]">
            SHL HRM <ArrowUpRight aria-hidden="true" size={13} />
          </span>
        </div>
      </section>

      <section className="flex min-h-[calc(100vh-260px)] items-center justify-center px-6 py-12 sm:px-10 sm:py-16 lg:min-h-screen lg:px-14 lg:py-14 xl:px-20">
        <div className="auth-entrance w-full max-w-[430px]">
          <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-[#e3dfd4] bg-white/75 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.17em] text-[#826b39] shadow-[0_2px_8px_rgba(37,34,25,0.025)]">
            <Fingerprint aria-hidden="true" size={13} strokeWidth={1.7} />
            Secure SHL workspace
          </div>

          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8b8982]">
            {eyebrow}
          </p>
          <h1 className="mt-3 font-serif text-[clamp(2.5rem,4vw,3.25rem)] leading-[1.05] tracking-[-0.045em] text-[#20211f]">
            {title}
          </h1>
          <p className="mt-3 max-w-[365px] text-[14px] leading-6 text-[#77766f]">
            {description}
          </p>

          {notice && (
            <div
              role="status"
              className={`auth-message-enter mt-6 rounded-xl border px-4 py-3 text-[13px] leading-5 ${
                notice.kind === "success"
                  ? "border-[#d9e4d7] bg-[#f5faf3] text-[#456346]"
                  : "border-[#e2d9bf] bg-[#fffaf0] text-[#705a2d]"
              }`}
            >
              {notice.text}
            </div>
          )}

          {children}

          <div className="mt-9 flex items-start gap-3 border-t border-[#e5e1d8] pt-5 text-xs leading-5 text-[#85837c]">
            <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-[#ebe5d7] text-[#846e3d]">
              <Fingerprint aria-hidden="true" size={14} strokeWidth={1.7} />
            </span>
            <p>
              Access is verified through your SHL account. If you need help, contact your workspace administrator.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
