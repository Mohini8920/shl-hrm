import { useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Clock3, Layers, List, Sparkles } from "lucide-react";
import { calculateLeaveDays, getLeaveYearRange, LEAVE_TYPE_LABELS, LEAVE_TYPE_OPTIONS, TOTAL_ANNUAL_ALLOCATION } from "@/lib/hrm/leaves";
import { LeaveReviewForm } from "./forms";
import { Badge, Editor, Filter, Metric, PageHeader, PersonLabel, Results, SearchBox, formatDate, type PageData, type Row } from "./shared";

function duration(row: Row, start = String(row.start_date), end = String(row.end_date)) {
  return calculateLeaveDays(start, end, row.duration_type === "half_day" ? "half_day" : "full_day");
}
function days(n: number) {
  return n + (n === 1 ? " day" : " days");
}

function LeaveCalendar({ rows, today }: { rows: Row[]; today: string }) {
  const [month, setMonth] = useState(today.slice(0, 7));
  const first = new Date(month + "-01T00:00:00Z");
  const shift = (delta: number) => new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + delta, 1));
  const count = new Date(shift(1).getTime() - 86400000).getUTCDate();
  const heading = first.toLocaleDateString("en", { month:"long", year:"numeric", timeZone:"UTC" });
  return <div>
    <div className="hr-row">
      <h2>{heading}</h2>
      <div className="hr-buttons">
        <button aria-label="Previous month" onClick={() => setMonth(shift(-1).toISOString().slice(0, 7))}><ChevronLeft size={16} /></button>
        <button onClick={() => setMonth(today.slice(0, 7))}>Today</button>
        <button aria-label="Next month" onClick={() => setMonth(shift(1).toISOString().slice(0, 7))}><ChevronRight size={16} /></button>
      </div>
    </div>
    <div className="hr-table-scroll">
      <div className="hr-month">
        {["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(day => <b key={day}>{day}</b>)}
        {Array.from({length:count}, (_,idx) => {
          const iso = month + "-" + String(idx + 1).padStart(2,"0");
          return <div key={iso} style={idx ? undefined : { gridColumnStart: first.getUTCDay() + 1 }} aria-current={iso === today ? "date" : undefined}>
            {idx + 1}
            {rows.filter(row => ["pending","approved"].includes(String(row.status)) && String(row.start_date) <= iso && String(row.end_date) >= iso)
              .map(row => <small data-status={String(row.status)} key={row.id}>{String(row.employee_name)} · {String(row.status)}</small>)}
          </div>;
        })}
      </div>
    </div>
    <p>Only approved and pending requests appear on the calendar.</p>
  </div>;
}

export function Leaves(data: PageData) {
  const { records, canManage, options, today, startMonth } = data;
  const [person, setPerson] = useState("");
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("");
  const [status, setStatus] = useState(data.initialStatus ?? "");
  const [calendar, setCalendar] = useState(false);
  const [order, setOrder] = useState("new");
  const year = getLeaveYearRange(startMonth, new Date(today + "T00:00:00Z"));
  const employees = options.employees ?? [];
  const eligible = new Set(employees.filter(e => !person || e.value === person).map(e => e.value));
  const selected = records.filter(row => !person || person === row.employee_id);
  // The allocation uses current headcount. Approved days remain in the year's history after someone leaves.
  const approved = selected.filter(row => row.status === "approved" &&
    String(row.start_date) <= year.end && String(row.end_date) >= year.start);
  const used = (row: Row) => duration(row, String(row.start_date) < year.start ? year.start : String(row.start_date),
    String(row.end_date) > year.end ? year.end : String(row.end_date));
  const counts = LEAVE_TYPE_OPTIONS.map(option => ({
    ...option, total: (option.allocation ?? 0) * eligible.size,
    used: approved.filter(row => row.leave_type === option.value).reduce((sum,row) => sum + used(row), 0),
  }));
  const total = TOTAL_ANNUAL_ALLOCATION * eligible.size;
  const available = total - counts.reduce((sum,c) => sum + (c.allocation ? c.used : 0), 0);
  const pending = selected.filter(row => row.status === "pending");
  const rows = selected.filter(row => (!kind || kind === row.leave_type) && (!status || row.status === status)
    && [row.employee_name,row.employee_code,row.reason].join(" ").toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a,b) => String(b.created_at).localeCompare(String(a.created_at)) * (order === "new" ? 1 : -1));

  function filter(state = "", type = "") {
    setStatus(state); setKind(type); setQuery(""); setCalendar(false);
    requestAnimationFrame(() => document.getElementById("requests")?.scrollIntoView({block:"start"}));
  }
  return <main className="hr-module">
    <PageHeader title="Leave Management" context={`Leave year ${year.label}`} description="Track leave balances, review requests, and view upcoming time off.">
      {canManage && <Filter name={`All employees (${employees.length})`} value={person} set={setPerson} options={employees} />}
      <Editor data={data} title="Apply Leave" />
    </PageHeader>
    <section className="hr-tiles" aria-label="Leave balances">
      <Metric title="Total Leave Allocation" icon={Layers} value={days(total)} detail="Casual 6 · Sick 6 · Earned 12 per year" onClick={() => filter()} />
      <Metric title="Available Leave Balance" icon={Sparkles} value={days(available)} detail="Remaining paid leave this year" onClick={() => filter("approved")} />
      <Metric title="Approved Leaves" icon={CalendarDays} value={days(approved.reduce((sum,row) => sum + used(row), 0))} detail={`Approved in ${year.label}`} onClick={() => filter("approved")} />
      <Metric title="Pending Requests" icon={Clock3} value={pending.length} detail={days(pending.reduce((sum,row) => sum + duration(row), 0)) + " awaiting review"} active={status === "pending"} onClick={() => filter("pending")} />
    </section>
    <div className="hr-tiles balances">
      {counts.map(item => <button key={item.value} onClick={() => filter("", item.value)}>
        <span className="hr-row"><b>{LEAVE_TYPE_LABELS[item.value]}</b>
          <small>{item.allocation ? `${item.total - item.used} / ${item.total} left` : days(item.used) + " used"}</small>
        </span>
        <span className="hr-track"><span style={{ width: (item.total ? Math.min(100, item.used / item.total * 100) : 0) + "%" }} /></span>
      </button>)}
    </div>
    <p className="hr-help">Allocations use active headcount. Balances include approved leave for {year.label}. Requests include all dates.</p>
    <section className="hr-panel" id="requests">
      <div className="hr-buttons">
        <button aria-pressed={!calendar} onClick={() => setCalendar(false)}><List size={16} />Requests ({rows.length})</button>
        <button aria-pressed={calendar} onClick={() => {setCalendar(true);setStatus("");}}><CalendarDays size={16} />Leave Calendar</button>
      </div>
      <div className="hr-filters">
        <SearchBox value={query} set={setQuery} placeholder="Search employee or reason" />
        <Filter name="All statuses" value={status} set={setStatus} options={[
          {value:"pending",label:"Pending"},{value:"approved",label:"Approved"},...calendar ? [] : [{value:"rejected",label:"Rejected"}],
        ]} />
        <Filter name="All leave types" value={kind} set={setKind} options={Object.entries(LEAVE_TYPE_LABELS).map(([value,label]) => ({value,label}))} />
        {!calendar && <select aria-label="Sort requests" value={order} onChange={e => setOrder(e.target.value)}>
          <option value="new">Newest applied</option><option value="old">Oldest applied</option>
        </select>}
        {(query || kind || status || person) && <button className="hr-link" onClick={() => { setPerson("");filter(); }}>Clear filters</button>}
      </div>
      {calendar ? <LeaveCalendar rows={rows} today={today} /> :
        <Results key={JSON.stringify([query,kind,status,order,person])} rows={rows}
          columns={["Employee","Type","Start","End","Days","Applied","Reason","Status",...canManage ? ["Actions"] : []]}
          render={row => <tr key={row.id}>
            <td><PersonLabel row={row} /></td><td>{LEAVE_TYPE_LABELS[String(row.leave_type)] ?? "Other"}</td>
            <td>{formatDate(row.start_date)}</td><td>{formatDate(row.end_date)}</td>
            <td>{duration(row)}</td><td>{formatDate(row.created_at)}</td>
            <td>{String(row.reason ?? "—")}{!!row.review_note && <small>Note · {String(row.review_note)}</small>}</td>
            <td><Badge value={row.status} /></td>
            {canManage && <td>{row.status === "pending" ? <LeaveReviewForm leaveId={row.id} /> : "—"}</td>}
          </tr>} />}
    </section>
  </main>;
}
