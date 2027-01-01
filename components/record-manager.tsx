"use client";

import Link from "next/link";
import { useState } from "react";
import { CalendarCheck, CalendarMinus, Clock3, UserRoundX } from "lucide-react";
import { Employees } from "./records/employees";
import { Leaves } from "./records/leaves";
import { AttendanceQuickActions } from "./records/forms";
import { Actions, Badge, DownloadCsv, Editor, Filter, Metric, PageHeader, Results, SearchBox, formatDate, label, type PageData } from "./records/shared";

export function RecordManager(data: PageData) {
  if (data.module === "employees") return <Employees {...data} />;
  if (data.module === "leaves") return <Leaves {...data} />;
  return <Records {...data} />;
}

function Records(data: PageData) {
  const { module, definition, records, canManage, options, date, total } = data;
  const attendance = module === "attendance";
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const filtered = records.filter(row =>
    (!status || row.status === status) && (!from || String(row.work_date) >= from) && (!to || String(row.work_date) <= to) &&
    definition.columns.some(col => String(row[col.key] ?? "").toLowerCase().includes(query.trim().toLowerCase()))
  );
  const summaries = [
    {key:"present", title:"Present", icon:CalendarCheck}, {key:"absent", title:"Absent", icon:UserRoundX},
    {key:"late", title:"Late", icon:Clock3}, {key:"half_day", title:"Half day", icon:CalendarMinus},
  ];
  return <main className="hr-module">
    <PageHeader title={definition.title} description={definition.description} context={date ? formatDate(date) : definition.title}>
      {date && <Link className="hr-btn" href="/attendance">All dates</Link>}
      {attendance && <DownloadCsv name="attendance-records" rows={[
        ["Employee","Date","Check in","Check out","Status","Notes"],
        ...filtered.map(row => [row.employee_name, row.work_date, row.check_in, row.check_out, row.status, row.notes]),
      ]} />}
      <Editor data={data} title={attendance ? "Add attendance" : "New record"} />
    </PageHeader>
    {attendance && <>
      <section className="hr-tiles" aria-label="Attendance summary">
        {summaries.map(s => <Metric key={s.key} title={s.title} icon={s.icon} active={status === s.key}
          value={records.filter(row => row.status === s.key).length}
          detail={date ? formatDate(date) : records.length === 1 ? "Latest record" : `Latest ${records.length} records`}
          onClick={() => { setStatus(status === s.key ? "" : s.key); setQuery(""); setFrom(""); setTo(""); }} />)}
      </section>
      {canManage ? <AttendanceQuickActions employees={options.employees ?? []} /> :
        <p className="hr-help">Contact HR to record or correct a check-in or check-out.</p>}
    </>}
    <section className="hr-panel">
      <div className="hr-row"><h2>Records</h2><span>{filtered.length} of {total} {total === 1 ? "record" : "records"}</span></div>
      {total > records.length && <p>Search and export cover the latest {records.length} records.</p>}
      <div className="hr-filters">
        <SearchBox value={query} set={setQuery} />
        {attendance && <>
          <Filter name="All statuses" set={setStatus} value={status} options={definition.fields.find(f => f.name === "status")?.choices ?? []} />
          {!date && <>
            <label>From <input type="date" aria-label="From date" value={from} onChange={e => setFrom(e.target.value)} /></label>
            <label>To <input type="date" aria-label="To date" value={to} onChange={e => setTo(e.target.value)} /></label>
          </>}
        </>}
        {(query || status || from || to) && <button className="hr-link" onClick={() => {setQuery(""); setStatus(""); setFrom(""); setTo("");}}>Clear filters</button>}
      </div>
      <Results key={JSON.stringify([query,status,from,to])} rows={filtered}
        columns={[...definition.columns.map(c => c.label), ...canManage ? ["Actions"] : []]}
        render={row => <tr key={row.id}>
          {definition.columns.map(({ key }) => <td key={key}>
            {key === "status" ? <Badge value={row[key]} /> :
              key === "work_date" || key === "created_at" ? formatDate(row[key]) :
              key === "employee_name" && canManage ? <Link className="hr-link" href={`/employees?employee=${row.employee_id}`}>{label(row[key])}</Link>
              : String(row[key] ?? "—")}
          </td>)}
          {canManage && <td><Actions data={data} row={row} /></td>}
        </tr>} />
    </section>
  </main>;
}
