"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function EmployeeCredentialsCard({
  email,
  password,
  onDone,
}: {
  email: string;
  password: string;
  onDone: () => void;
}) {
  const [copied, setCopied] = useState<"email" | "password" | null>(null);

  async function copyValue(label: "email" | "password", value: string) {
    await navigator.clipboard.writeText(value);
    setCopied(label);
    setTimeout(() => setCopied(null), 1500);
  }

  return (
    <div className="space-y-4 rounded-xl border border-[#d3dfd0] bg-[#f4f8f2] p-5">
      <div>
        <h3 className="text-sm font-semibold text-[#1e2222]">
          Employee Login Created
        </h3>
        <p className="mt-1 text-xs text-[#65655f]">
          Copy these credentials now. The password is shown only once and is not
          stored in the database.
        </p>
      </div>

      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2 rounded-lg border border-[#e7e8ee] bg-white px-3 py-2">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#858a97]">
              Login ID
            </p>
            <p className="truncate font-mono text-xs text-[#252833]">{email}</p>
          </div>
          <button
            type="button"
            onClick={() => copyValue("email", email)}
            className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[#514ed5] hover:bg-[#f3f2ff]"
          >
            {copied === "email" ? <Check size={13} /> : <Copy size={13} />}
            {copied === "email" ? "Copied" : "Copy"}
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-lg border border-[#e7e8ee] bg-white px-3 py-2">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#858a97]">
              Password
            </p>
            <p className="truncate font-mono text-xs text-[#252833]">
              {password}
            </p>
          </div>
          <button
            type="button"
            onClick={() => copyValue("password", password)}
            className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[#514ed5] hover:bg-[#f3f2ff]"
          >
            {copied === "password" ? <Check size={13} /> : <Copy size={13} />}
            {copied === "password" ? "Copied" : "Copy"}
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={onDone}
        className="w-full rounded-lg bg-[#514ed5] px-4 py-2 text-xs font-semibold text-white hover:bg-[#4340be]"
      >
        Done
      </button>
    </div>
  );
}