import { useState } from "react";
import { Clock3, Eye, GraduationCap, LayoutGrid, List, UserPlus, UsersRound, UserRoundCheck } from "lucide-react";
import { Actions, Badge, Dialog, DownloadCsv, Editor, Filter, Metric, PageHeader, PersonLabel, Results, SearchBox, formatDate, label, type PageData, type Row } from "./shared";

export function Employees(data: PageData) {
  const { records, options, definition, canManage, today } = data;
  const [person, setPerson] = useState(data.employeeId);
  const [query, setQuery] = useState("");
  const [team, setTeam] = useState("");
  const [role, setRole] = useState("");
  const [type, setType] = useState("");
  const [status, setStatus] = useState(data.initialStatus ?? "");
  const [order, setOrder] = useState("new");
  const [recent, setRecent] = useState(false);
  const [grid, setGrid] = useState(false);
  const selected = records.find(row => row.id === person);
  const teams = options.departments ?? [];
  const roles = options.designations ?? [];
  const types = definition.fields.find(field => field.name === "employment_type")?.choices ?? [];
  const statuses = definition.fields.find(field => field.name === "status")?.choices ?? [];
  const department = (row: Row) => teams.find(item => item.value === row.department_id)?.label ?? "Unassigned";
  const position = (row: Row) => roles.find(item => item.value === row.designation_id)?.label ?? "No designation";
  const age = (row: Row) => Math.floor((Date.parse(today) - Date.parse(String(row.created_at).slice(0, 10))) / 86400000);
  const isRecent = (row: Row) => age(row) >= 0 && age(row) < 30;
  const activity = [...records].sort((a,b) => String(b.updated_at).localeCompare(String(a.updated_at))).slice(0, 5);
  const distribution = [...new Set(records.map(row => String(row.department_id ?? "none")))]
    .map(value => ({ value, name: teams.find(t => t.value === value)?.label ?? "Unassigned",
      count: records.filter(row => (row.department_id ?? "none") === value).length }))
    .sort((a,b) => b.count - a.count);
  const typeCounts = types.map(item => ({ ...item, count: records.filter(row => row.employment_type === item.value).length }));
  const matches = records.filter(row =>
    (!team || (row.department_id ?? "none") === team) && (!role || role === row.designation_id) &&
    (!type || type === row.employment_type) && (!status || status === row.status) && (!recent || isRecent(row)) &&
    [row.full_name, row.email, row.employee_code, department(row), position(row)].join(" ").toLowerCase().includes(query.trim().toLowerCase())
  ).sort((a,b) => order === "name" ? String(a.full_name).localeCompare(String(b.full_name)) :
    String(b.created_at).localeCompare(String(a.created_at)) * (order === "old" ? -1 : 1));
  const percent = (n: number) => Math.round(n * 100 / (records.length || 1));
  const active = records.filter(row => row.status === "active").length;
  function showDirectory() {
    requestAnimationFrame(() => document.getElementById("directory")?.scrollIntoView({ block: "start" }));
  }
  function reset() {
    setQuery(""); setTeam(""); setRole(""); setType(""); setStatus(""); setRecent(false);
  }
  function filterBy(select?: () => void) {
    reset(); select?.(); showDirectory();
  }

  return <main className="hr-module">
    <PageHeader title="Employee Management" context={canManage ? "Employees · HR / Admin" : "Employees"}
      description="Manage employee profiles, interns, reporting lines, and workforce records.">
      {canManage && <DownloadCsv name="employees" rows={[
        ["Employee", "Employee ID", "Email", "Department", "Designation", "Type", "Status", "Joining date"],
        ...matches.map(row => [row.full_name, row.employee_code, row.email, department(row), position(row), row.employment_type, row.status, row.hire_date]),
      ]} />}
      <button className="hr-btn" onClick={() => filterBy()}><UsersRound size={15} />View all</button>
      <Editor data={data} title="Add Employee" />
    </PageHeader>
    {canManage && <>
      <section className="hr-tiles five" aria-label="Workforce totals">
        <Metric title="Total Employees" value={records.length} icon={UsersRound} detail="Organization headcount" onClick={() => filterBy()} />
        <Metric title="Active Employees" value={active} icon={UserRoundCheck} detail={percent(active) + "% of workforce"} active={status === "active"} onClick={() => filterBy(() => setStatus("active"))} />
        <Metric title="Interns" value={records.filter(row => row.employment_type === "intern").length} icon={GraduationCap} detail="Internship track" active={type === "intern"} onClick={() => filterBy(() => setType("intern"))} />
        <Metric title="On Leave" value={records.filter(row => row.status === "on_leave").length} icon={Clock3} detail="Currently away" active={status === "on_leave"} onClick={() => filterBy(() => setStatus("on_leave"))} />
        <Metric title="Recently Added" value={records.filter(isRecent).length} icon={UserPlus} detail="Last 30 days" active={recent} onClick={() => filterBy(() => setRecent(true))} />
      </section>
      <div className="hr-insights">
        <section className="hr-panel">
          <h2>Workforce Distribution</h2><p>Choose a department or employment type to filter the directory.</p>
          <div className="hr-distribution">
            <div><h3>By department</h3>
              {!records.length && <p>No employees yet.</p>}
              {distribution.map(item => <button key={item.value} onClick={() => filterBy(() => setTeam(item.value))}>
                <span>{item.name}<small>{item.count} ({percent(item.count)}%)</small></span>
                <span className="hr-track"><span style={{ width: percent(item.count) + "%" }} /></span>
              </button>)}
            </div>
            <div><h3>Employment type mix</h3>
              <div className="hr-stack">{typeCounts.map(item => <span key={item.value} style={{ width: (100 * item.count / (records.length || 1)) + "%" }} />)}</div>
              {typeCounts.map(item => <button className="hr-type" key={item.value} onClick={() => filterBy(() => setType(item.value))}>
                {item.label} <b>{item.count}</b>
              </button>)}
            </div>
          </div>
        </section>
        <section className="hr-panel">
          <div className="hr-row"><h2>Recent Employee Activity</h2><button className="hr-link" onClick={() => filterBy()}>View all</button></div>
          <p>Latest additions and profile updates</p>
          {activity.map(row => <button className="hr-activity" key={row.id} onClick={() => setPerson(row.id)}>
            <PersonLabel row={{...row, email: null}} /><Badge value={row.status} />
          </button>)}
        </section>
      </div>
    </>}
    <section className="hr-panel" id="directory">
      <div className="hr-row">
        <div><h2>Employee Directory</h2><p>Choose an employee to see their profile and reporting line.</p></div>
        <Editor data={data} secondary title="New Record" />
      </div>
      <div className="hr-filters">
        <SearchBox value={query} set={setQuery} placeholder="Search employees" />
        {canManage && <>
          <Filter name="All departments" options={[{label:"Unassigned",value:"none"}, ...teams]} value={team} set={setTeam} />
          <Filter name="All designations" options={roles} value={role} set={setRole} />
        </>}
        <Filter name="All types" options={types} value={type} set={setType} />
        <Filter name="All statuses" options={statuses} value={status} set={setStatus} />
        <select aria-label="Sort employees" value={order} onChange={e => setOrder(e.target.value)}>
          <option value="new">Recently added</option><option value="old">Oldest first</option><option value="name">Name A–Z</option>
        </select>
      </div>
      <div className="hr-row hr-count">
        <span>Showing {matches.length} of {records.length} employees {recent && " · Last 30 days"}</span>
        <div className="hr-buttons">
          <button className="hr-link" onClick={reset}>Clear filters</button>
          <button aria-label="List view" aria-pressed={!grid} onClick={() => setGrid(false)}><List size={16} /></button>
          <button aria-label="Grid view" aria-pressed={grid} onClick={() => setGrid(true)}><LayoutGrid size={16} /></button>
        </div>
      </div>
      <Results key={JSON.stringify([query,team,role,status,type,recent,order])} rows={matches} grid={grid}
        columns={["Employee","Employee ID","Department & role","Type","Status","Joining date","Actions"]}
        render={row => grid ? <article key={row.id}>
          <button onClick={() => setPerson(row.id)}><PersonLabel row={row} /></button>
          <p>{department(row)} · {position(row)}</p><Badge value={row.status} /><Actions data={data} row={row} />
        </article> : <tr key={row.id}>
          <td><button onClick={() => setPerson(row.id)}><PersonLabel row={row} /></button></td>
          <td>{String(row.employee_code)}</td>
          <td>{department(row)}<small>{position(row)}</small></td>
          <td>{label(row.employment_type)}</td><td><Badge value={row.status} /></td>
          <td>{formatDate(row.hire_date)}</td><td><div className="hr-buttons">
            <button className="hr-link" onClick={() => setPerson(row.id)}><Eye size={14} />View</button>
            <Actions data={data} row={row} />
          </div></td>
        </tr>} />
    </section>
    {person && <Dialog title="Employee profile" close={() => setPerson(undefined)}>
      {selected ? <>
        <PersonLabel row={selected} />
        <dl className="hr-profile">
          {Object.entries({
            "Employee ID":selected.employee_code, Status:label(selected.status), Department:department(selected),
            Designation:position(selected), Type:label(selected.employment_type), Phone:selected.phone,
            "Joining date":formatDate(selected.hire_date), "Reports to":records.find(item => item.id === selected.manager_id)?.full_name,
          }).map(([key,value]) => <div key={key}><dt>{key}</dt><dd>{String(value || "Not set")}</dd></div>)}
        </dl>
        <Actions data={data} row={selected} />
      </> : <p>Employee unavailable.</p>}
    </Dialog>}
  </main>;
}
