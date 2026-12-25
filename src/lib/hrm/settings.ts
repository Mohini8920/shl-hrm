export type HrmPreferencesPayload = {
  user: {
    display_name: string;
    date_format: "YYYY-MM-DD" | "DD/MM/YYYY" | "MM/DD/YYYY";
    compact_sidebar: boolean;
  };
  attendance: {
    workweek: "mon_fri" | "mon_sat";
    shift_start: string;
    shift_end: string;
    late_grace_minutes: number;
    allow_self_checkin: boolean;
  };
  task_performance: {
    default_task_priority: "low" | "medium" | "high";
    review_cycle: "monthly" | "quarterly" | "annual";
    allow_self_review: boolean;
    overdue_task_reminders: boolean;
  };
  security: {
    session_timeout_minutes: number;
    require_strong_passwords: boolean;
    audit_login_activity: boolean;
  };
  privacy: {
    contact_visibility: "admin_hr" | "managers" | "all_staff";
    document_access: "admin_hr" | "managers";
    mask_sensitive_ids: boolean;
  };
  notifications: {
    leave_requests: boolean;
    attendance_alerts: boolean;
    task_assignments: boolean;
    performance_reviews: boolean;
    document_expiry_alerts: boolean;
    digest_frequency: "instant" | "daily" | "weekly";
  };
};

export const defaultHrmPreferences: HrmPreferencesPayload = {
  user: {
    display_name: "",
    date_format: "DD/MM/YYYY",
    compact_sidebar: false,
  },
  attendance: {
    workweek: "mon_fri",
    shift_start: "09:30",
    shift_end: "18:30",
    late_grace_minutes: 15,
    allow_self_checkin: true,
  },
  task_performance: {
    default_task_priority: "medium",
    review_cycle: "quarterly",
    allow_self_review: true,
    overdue_task_reminders: true,
  },
  security: {
    session_timeout_minutes: 480,
    require_strong_passwords: true,
    audit_login_activity: true,
  },
  privacy: {
    contact_visibility: "admin_hr",
    document_access: "admin_hr",
    mask_sensitive_ids: true,
  },
  notifications: {
    leave_requests: true,
    attendance_alerts: true,
    task_assignments: true,
    performance_reviews: true,
    document_expiry_alerts: true,
    digest_frequency: "daily",
  },
};

export function mergeHrmPreferences(raw: unknown): HrmPreferencesPayload {
  const obj = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const section = <K extends keyof HrmPreferencesPayload>(key: K): HrmPreferencesPayload[K] => {
    const val = obj[key];
    const extra = val && typeof val === "object" ? (val as Record<string, unknown>) : {};
    return { ...defaultHrmPreferences[key], ...extra } as HrmPreferencesPayload[K];
  };

  return {
    user: section("user"),
    attendance: section("attendance"),
    task_performance: section("task_performance"),
    security: section("security"),
    privacy: section("privacy"),
    notifications: section("notifications"),
  };
}
