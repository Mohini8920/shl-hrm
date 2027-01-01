import Link from "next/link";
import { ArrowUpRight, Bell, CalendarDays, ChevronRight, Search } from "lucide-react";
import { AttendanceBanner, PeopleGrid } from "./people-grid";
import type { Person } from "./people-data";

type DashboardProps = {
  people: Person[] | null;
  departments: number;
  attendance: number;
  pending: number;
  today: string;
  clock: string;
  hoursPerDay: number;
  holidays: { id: string; name: string; holiday_date: string }[];
  leaves: { id: string; leave_type: string; start_date: string; end_date: string; status: string }[];
};

function shortDate(date: string) {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(date));
}

function CheckInChart({ checkedIn, active }: { checkedIn: number; active: number }) {
  const percent = active ? `${Math.round(checkedIn * 100 / active)}%` : "—";
  return (
    <Link className="people-ring" href="/attendance"
      aria-label={`Checked in today: ${checkedIn} of ${active} active employees. Open attendance.`}>
      <svg viewBox="0 0 240 240" aria-hidden="true">
        <defs>
          <linearGradient id="checkin-light" x1="0.55" x2="0.42" y1="0" y2="1">
            <stop stopColor="#ffd2a8" />
            <stop offset=".27" stopColor="#8cf1c5" />
            <stop offset=".56" stopColor="#4ce5e9" />
            <stop offset=".81" stopColor="#84a7ff" />
            <stop offset="1" stopColor="#d78af4" />
          </linearGradient>
          <path id="checkin-curve" d="M34 77 C55 49 51 7 83 12 C108 16 119 22 150 13 C184 4 188 53 209 76 C232 103 239 134 218 162 C205 182 172 185 147 204 C124 222 106 238 73 227 C45 218 52 190 35 164 C7 122 -1 113 34 77Z" />
        </defs>
        <g fill="url(#checkin-light)">
          <use href="#checkin-curve" opacity=".105" transform="rotate(40 120 120)" />
          <use href="#checkin-curve" opacity=".08" transform="rotate(-18 120 120)" />
          <use href="#checkin-curve" />
        </g>
        <circle cx="120" cy="118" r="88" fill="#202020" />
        <circle cx="120" cy="118" r="73" fill="none" stroke="#ffffff0e" />
      </svg>
      <span className="people-ring-text">
        <span>Checked in</span>
        <strong>{percent}</strong>
        <span>{active ? `${checkedIn} of ${active} today` : "No active staff"}</span>
      </span>
    </Link>
  );
}

export function Dashboard({ people, departments, attendance, pending, today, clock, hoursPerDay, holidays, leaves }: DashboardProps) {
  const active = people?.filter((person) => person.active) ?? [];
  const checkedIn = active.filter((person) => person.progress !== null).length;
  const metrics = [
    ...(people ? [{ label: "Employees", value: people.length, href: "/employees" }] : []),
    { label: "Attendance", value: attendance, href: `/attendance?date=${today}` },
    { label: "Holiday Calendar", value: holidays[0] ? shortDate(holidays[0].holiday_date) : "—", href: "/holidays" },
    { label: "Pending leave", value: pending, href: "/leaves?status=pending" },
  ];
  return (
    <main className="people-dashboard">
      <div className="people-center">
        {people ? <PeopleGrid people={people} hoursPerDay={hoursPerDay} /> : (
          <>
            <div className="people-crumb">Dashboard <ChevronRight size={13} /> <span>Personal</span></div>
            <h1>My workspace</h1>
            <AttendanceBanner personal />
          </>
        )}
        <div className="people-updates">
          <section>
            <h2><Link href="/holidays">Upcoming holidays <ArrowUpRight size={17} /></Link></h2>
            {!holidays.length && <p>No upcoming holidays.</p>}
            <ul>
              {holidays.map((holiday) => (
                <li key={holiday.id}>
                  <span>{holiday.name}</span>
                  <time dateTime={holiday.holiday_date}>{shortDate(holiday.holiday_date)}</time>
                </li>
              ))}
            </ul>
          </section>
          <section>
            <h2><Link href="/leaves">Recent leave requests <ArrowUpRight size={17} /></Link></h2>
            {!leaves.length && <p>No leave requests yet.</p>}
            <ul>
              {leaves.map((leave) => (
                <li key={leave.id}>
                  <span>{leave.leave_type} · {shortDate(leave.start_date)}
                    {leave.end_date !== leave.start_date && ` – ${shortDate(leave.end_date)}`}</span>
                  <span data-status={leave.status}>{leave.status}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
      <aside className="people-stats" aria-label="Dashboard statistics">
        <div className="people-actions">
          {people ? <a href="#people-search" aria-label="Focus employee search" title="Search people"><Search size={19} /></a>
            : <Link href="/holidays" aria-label="Holiday calendar"><CalendarDays size={19} /></Link>}
          <Link href="/leaves?status=pending" aria-label={`${pending} pending leave requests`}
            title={`${pending} pending leave requests`} data-pending={pending > 0}>
            <Bell size={19} />
          </Link>
        </div>
        <section>
          <div className="people-date">
            <h2>{people ? "Statistics" : "Today"}</h2>
            <time dateTime={today} title={`Organization time at page load: ${today} ${clock}`}>{shortDate(today)}</time>
          </div>
          {people && <CheckInChart checkedIn={checkedIn} active={active.length} />}
        </section>
        <section>
          {people && <h2>Overview</h2>}
          <div className="people-metrics">
            {metrics.map((metric) => (
              <Link key={metric.label} href={metric.href} title={metric.href.startsWith("/attendance") ? "Today's attendance records" : metric.href === "/holidays" ? "Next holiday" : metric.label}>
                <span>{metric.label}</span>
                <strong>{metric.value}</strong>
              </Link>
            ))}
          </div>
          {people && (
            <div className="people-shortcuts">
              <Link href="/employees?status=active">Active staff <strong>{active.length}</strong><ArrowUpRight size={14} /></Link>
              <Link href="/departments">Departments <strong>{departments}</strong><ArrowUpRight size={14} /></Link>
            </div>
          )}
        </section>
      </aside>
    </main>
  );
}
