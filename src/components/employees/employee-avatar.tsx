"use client";

import { useState } from "react";
import {
  EMPLOYEE_STATUS_META,
  type EmployeeStatus,
} from "@/lib/employees/types";
import {
  getAvatarGradient,
  getEmployeeInitials,
} from "@/lib/employees/utils";

interface EmployeeAvatarProps {
  firstName: string;
  lastName: string;
  seed: string;
  avatarUrl?: string | null;
  status?: EmployeeStatus;
  size?: "sm" | "md" | "lg" | "xl";
  showStatusDot?: boolean;
}

const SIZE_CLASSES = {
  sm: "size-8 text-xs",
  md: "size-10 text-xs",
  lg: "size-12 text-sm",
  xl: "size-16 text-lg",
} as const;

const DOT_CLASSES = {
  sm: "size-2.5 right-0 bottom-0",
  md: "size-2.5 right-0 bottom-0",
  lg: "size-3 right-0 bottom-0",
  xl: "size-3.5 right-0.5 bottom-0.5",
} as const;

export function EmployeeAvatar({
  firstName,
  lastName,
  seed,
  avatarUrl,
  status,
  size = "md",
  showStatusDot = false,
}: EmployeeAvatarProps) {
  const [imageError, setImageError] = useState(false);
  const initials = getEmployeeInitials(firstName, lastName);
  const gradient = getAvatarGradient(seed);
  const showImage = Boolean(avatarUrl && !imageError);

  return (
    <span className="relative inline-flex shrink-0 select-none">
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          alt={`${firstName} ${lastName}`.trim() || "Employee"}
          className={`${SIZE_CLASSES[size]} rounded-full object-cover ring-2 ring-white shadow-xs`}
          onError={() => setImageError(true)}
          src={avatarUrl ?? undefined}
        />
      ) : (
        <span
          aria-hidden="true"
          className={`${SIZE_CLASSES[size]} inline-flex items-center justify-center rounded-full bg-gradient-to-br ${gradient} font-semibold tracking-tight ring-2 ring-white shadow-xs`}
        >
          {initials}
        </span>
      )}
      {showStatusDot && status ? (
        <span
          className={`absolute rounded-full ring-2 ring-white ${DOT_CLASSES[size]} ${EMPLOYEE_STATUS_META[status].dotClass}`}
          title={EMPLOYEE_STATUS_META[status].label}
        />
      ) : null}
    </span>
  );
}
