"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, ChevronDown, ChevronRight, Clock3, Search, SlidersHorizontal } from "lucide-react";
import type { Person } from "./people-data";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export function AttendanceBanner({ personal = false }: { personal?: boolean }) {
  return (
    <Link className="people-banner" href="/attendance"
      style={{ backgroundImage: `url("${basePath}/dashboard/attendance.webp")` }}>
      <strong>{personal ? "My" : "Daily"}<br />attendance</strong>
      <span>{personal ? "My records" : "Check in / out"} <ArrowUpRight size={14} /></span>
    </Link>
  );
}

function PersonCard({ person, hoursPerDay }: { person: Person; hoursPerDay: number }) {
  // Decorative illustrations are stable across searches, sorting and page changes.
  const avatar = Number.parseInt(person.id.slice(-8), 16) % 9;
  const progress = person.progress;
  const detail = progress === null ? person.status : `${progress}% of the ${hoursPerDay}-hour workday`;
  return (
    <Link className="people-card" href={`/employees?employee=${encodeURIComponent(person.id)}`}
      prefetch={false} title={`${person.name} · ${person.team} · ${detail}`}>
      <span className="people-avatar" aria-hidden="true" style={{
        backgroundImage: `url("${basePath}/dashboard/avatar-sheet.webp")`,
        backgroundPosition: `${avatar % 3 * 50}% ${Math.floor(avatar / 3) * 50}%`,
      }} />
      <strong>{person.name}</strong>
      <span className="people-role">{person.position}</span>
      <span className="people-workday">
        <Clock3 size={13} aria-hidden="true" />
        {progress === null ? <span>{person.status}</span> : (
          <>
            <span className="people-track" aria-hidden="true"><span style={{ width: `${progress}%` }} /></span>
            <span>{progress}%<span className="sr-only"> of the {hoursPerDay}-hour workday</span></span>
          </>
        )}
      </span>
    </Link>
  );
}

export function PeopleGrid({ people, hoursPerDay }: { people: Person[]; hoursPerDay: number }) {
  const [query, setQuery] = useState("");
  const [position, setPosition] = useState("");
  const [team, setTeam] = useState("");
  const [limit, setLimit] = useState(7);
  const keyword = query.trim().toLowerCase();
  const matches = people.filter((person) =>
    (!position || person.position === position) && (!team || person.team === team) &&
    [person.name, person.team, person.position].some((value) => value.toLowerCase().includes(keyword))
  );
  const filters = [
    { label: "Position", value: position, change: setPosition, options: people.map((p) => p.position), icon: ChevronDown },
    { label: "Team", value: team, change: setTeam, options: people.map((p) => p.team), icon: SlidersHorizontal },
  ];

  return (
    <>
      <div className="people-crumb">Dashboard <ChevronRight size={13} /> <span>{team || "All teams"}</span></div>
      <h1 aria-live="polite">
        <Link href="/employees" title="Open employee directory">
          {matches.length} {matches.length === 1 ? "Person" : "People"}
        </Link>
      </h1>
      <div className="people-tools" role="search" aria-label="Filter employees">
        <label className="people-search">
          <Search size={16} />
          <input id="people-search" type="search" aria-label="Search people" placeholder="Search people"
            value={query} onChange={(event) => { setQuery(event.target.value); setLimit(7); }} />
        </label>
        {filters.map(({ label, value, change, options, icon: Icon }) => (
          <label className="people-select" key={label}>
            <select aria-label={label} value={value} onChange={(event) => { change(event.target.value); setLimit(7); }}>
              <option value="">{label}</option>
              {Array.from(new Set(options)).sort().map((option) => <option key={option}>{option}</option>)}
            </select>
            <Icon size={15} />
          </label>
        ))}
      </div>
      {matches.length > 0 ? (
        <section className="people-grid" aria-label="Employee directory">
          {matches.slice(0, limit).map((person) => <PersonCard key={person.id} person={person} hoursPerDay={hoursPerDay} />)}
          <AttendanceBanner />
        </section>
      ) : (
        <>
          <div className="people-empty" role="status">
            {people.length ? (
              <>No matching employees. <button type="button" onClick={() => {
                setQuery(""); setPosition(""); setTeam(""); setLimit(7);
              }}>Clear filters</button></>
            ) : <>No employees yet. <Link href="/employees">Add employee</Link></>}
          </div>
          <AttendanceBanner />
        </>
      )}
      {matches.length > limit && (
        <button type="button" className="people-more" onClick={() => setLimit(limit + 6)}>
          Show more people <ChevronDown size={15} />
        </button>
      )}
    </>
  );
}
