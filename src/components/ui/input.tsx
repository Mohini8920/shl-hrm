import type { ComponentProps } from "react";

type InputProps = ComponentProps<"input">;

export function Input({ className = "", ...props }: InputProps) {
  return (
    <input
      className={`h-12 w-full rounded-md border border-[#d8d6cf] bg-white px-3.5 text-[15px] text-[#20211f] outline-none transition placeholder:text-[#96958f] hover:border-[#b8b5ac] focus:border-[#9a8046] focus:ring-2 focus:ring-[#a98e54]/20 disabled:cursor-wait disabled:bg-[#f3f2ee] disabled:opacity-70 ${className}`}
      {...props}
    />
  );
}
