import type { ComponentProps } from "react";

type ButtonProps = ComponentProps<"button">;

export function Button({ className = "", ...props }: ButtonProps) {
  return (
    <button
      className={`inline-flex h-12 w-full items-center justify-center gap-2 rounded-md bg-[#11171a] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#252d2f] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#a98e54] disabled:cursor-wait disabled:opacity-60 ${className}`}
      {...props}
    />
  );
}
