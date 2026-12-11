import type { ComponentProps } from "react";

export function Button({
  className = "",
  ...props
}: ComponentProps<"button">) {
  return (
    <button
      className={`inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-[#11171a] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#252d2f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a98e54] disabled:cursor-wait disabled:opacity-60 ${className}`}
      {...props}
    />
  );
}
