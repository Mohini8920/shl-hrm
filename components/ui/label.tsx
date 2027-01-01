import type { ComponentProps } from "react";

export function Label({
  className = "",
  ...props
}: ComponentProps<"label">) {
  return (
    <label
      className={`block text-sm font-medium text-[#292b29] ${className}`}
      {...props}
    />
  );
}
