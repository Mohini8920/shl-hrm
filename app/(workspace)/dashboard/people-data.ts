import type { HrmContext } from "@/lib/hrm/context";

type EmployeeRow = {
  id: string;
  first_name: string;
  last_name: string;
  status: string;
  department: { name: string } | null;
  position: { title: string } | null;
  attendance: { check_in: string | null; check_out: string | null; status: string }[];
};

export type Person = {
  id: string;
  name: string;
  team: string;
  position: string;
  active: boolean;
  progress: number | null;
  status: string;
};

function minutes(time: string) {
  const [hours, mins] = time.split(":");
  return Number(hours) * 60 + Number(mins);
}

export function toPerson(row: EmployeeRow, clock: string, hoursPerDay: number): Person {
  const entry = row.attendance[0];
  const start = entry?.check_in;
  const active = row.status === "active";
  const worked = start && !["absent", "leave"].includes(entry.status)
    ? Math.max(0, minutes(entry.check_out ?? clock) - minutes(start))
    : null;
  const status = entry?.status ?? (active ? "Not checked in" : row.status);
  return {
    id: row.id,
    name: `${row.first_name} ${row.last_name}`.trim(),
    position: row.position?.title ?? "Unassigned",
    team: row.department?.name ?? "No department",
    active,
    progress: worked === null ? null : Math.min(100, Math.round(100 * worked / (60 * hoursPerDay))),
    status: status.replaceAll("_", " "),
  };
}

export async function loadPeople(
  context: Extract<HrmContext, { ok: true }>,
  today: string,
  clock: string,
  hoursPerDay: number,
) {
  const people: Person[] = [];
  // Keep employees without a check-in. The date filter only limits the embedded attendance rows.
  const batch = 500;
  do {
    const { data, count, error } = await context.supabase.from("employees")
      .select(`id,first_name,last_name,status,department:departments(name),
        position:designations(title),attendance(check_in,check_out,status)`, { count: "exact" })
      .eq("organization_id", context.organizationId)
      .eq("attendance.work_date", today)
      .order("first_name").order("id")
      .range(people.length, people.length + batch - 1)
      .overrideTypes<EmployeeRow[], { merge: false }>();
    if (error) return { error, people: null };
    people.push(...data.map((row) => toPerson(row, clock, hoursPerDay)));
    if (!data.length || people.length >= (count ?? 0)) break;
  } while (true);
  return { error: null, people };
}
