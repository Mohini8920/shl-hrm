import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight, Download, Pencil, Plus, Search, X, type LucideIcon } from "lucide-react";
import type { ModuleDefinition, ModuleKey, SelectOption } from "@/lib/hrm/modules";
import { DeleteRecordForm, RecordForm } from "./forms";

export type Row = { id: string } & Record<string, unknown>;
export type PageData = {
  module: ModuleKey;
  records: Row[];
  options: Record<string, SelectOption[]>;
  definition: ModuleDefinition;
  canManage: boolean;
  canRequestLeave: boolean;
  total: number;
  today: string;
  startMonth: number;
  employeeId?: string;
  initialStatus?: string;
  date?: string;
};

export function label(value: unknown) {
  return String(value ?? "").replaceAll("_", " ").replace(/^./, c => c.toUpperCase()) || "—";
}
export function formatDate(value: unknown) {
  if (!value) return "Not set";
  return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" })
    .format(new Date(String(value).slice(0, 10)));
}
export function Badge({ value }: { value: unknown }) {
  return <span className="hr-badge" data-status={String(value)}>{label(value)}</span>;
}
export function PersonLabel({ row }: { row: Row }) {
  const name = String(row.full_name ?? row.employee_name ?? "Employee");
  const initials = name.trim().split(/\s+/).map(part => part[0]).slice(0, 2).join("").toUpperCase();
  return <span className="hr-person">
    <span className="hr-initials" aria-hidden="true">{initials}</span>
    <span><b>{name}</b><small>{String(row.email || row.employee_code || "No contact added")}</small></span>
  </span>;
}
export function PageHeader({ title, description, context, children }: {
  title: string; description: string; context?: string; children?: ReactNode;
}) {
  return <header className="hr-header">
    <div>
      <div className="people-crumb"><Link href="/dashboard">Dashboard</Link><ChevronRight size={13} /><span>{context ?? title}</span></div>
      <h1>{title}</h1><p>{description}</p>
    </div>
    <div className="hr-buttons">{children}</div>
  </header>;
}
export function Metric({ icon: Icon, title, value, detail, active, onClick }: {
  icon: LucideIcon; title: string; value: ReactNode; detail: string; active?: boolean; onClick: () => void;
}) {
  return <button type="button" className="hr-metric" onClick={onClick} aria-pressed={active}>
    <span><Icon size={18} /><ArrowUpRight size={15} /></span>
    <strong>{value}</strong><b>{title}</b><small>{detail}</small>
  </button>;
}
export function Dialog({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog ref={ref} className="hr-dialog" aria-label={title} onCancel={close}>
    <div className="hr-row"><h2>{title}</h2><button aria-label="Close" onClick={close}><X size={19} /></button></div>
    {children}
  </dialog>;
}
export function Editor({ data, row, title, secondary = false }: {
  data: PageData; row?: Row; title?: string; secondary?: boolean;
}) {
  const [open, setOpen] = useState(false);
  if (!data.canManage && !(data.module === "leaves" && data.canRequestLeave)) return null;
  const text = title ?? (row ? "Edit" : "New record");
  return <>
    <button type="button" className={row ? "hr-link" : secondary ? "hr-btn" : "hr-btn primary"} onClick={() => setOpen(true)}>
      {row ? <Pencil size={14} /> : <Plus size={16} />}{text}
    </button>
    {open && <Dialog title={row ? "Edit record" : text} close={() => setOpen(false)}>
      <RecordForm definition={data.definition} module={data.module} options={data.options} record={row} />
    </Dialog>}
  </>;
}
export function Actions({ data, row }: { data: PageData; row: Row }) {
  return data.canManage && data.definition.editable ? <div className="hr-buttons">
    <Editor data={data} row={row} />
    <DeleteRecordForm module={data.module} recordId={row.id} />
  </div> : null;
}
export function SearchBox({ value, set, placeholder = "Search records" }: {
  value: string; set: (value: string) => void; placeholder?: string;
}) {
  return <label className="hr-search"><Search size={16} /><input type="search" value={value}
    placeholder={placeholder} aria-label={placeholder} onChange={event => set(event.target.value)} /></label>;
}
export function Filter({ name, value, set, options }: {
  name: string; value: string; set: (value: string) => void; options: SelectOption[];
}) {
  return <select aria-label={name} value={value} onChange={event => set(event.target.value)}>
    <option value="">{name}</option>
    {options.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
  </select>;
}
export function DownloadCsv({ name, rows }: { name: string; rows: unknown[][] }) {
  function download() {
    const escaped = rows.map(row => row.map(cell => {
      const value = String(cell ?? "").replaceAll('"', '""');
      return '"' + (/^[\s]*[=+@-]/.test(value) ? "'" : "") + value + '"';
    }).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF", escaped], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = name + ".csv";
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <button className="hr-btn" type="button" disabled={rows.length < 2} onClick={download}><Download size={15} />Export CSV</button>;
}
export function Results({ rows, columns, render, grid = false }: {
  rows: Row[]; columns: string[]; render: (row: Row) => ReactNode; grid?: boolean;
}) {
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  if (!rows.length) return <p className="hr-empty" role="status">No matching records.</p>;
  const pages = Math.ceil(rows.length / size);
  const current = Math.min(page, pages - 1);
  const visible = rows.slice(current * size, (current + 1) * size);
  return <>
    {grid ? <div className="hr-grid">{visible.map(render)}</div> :
      <div className="hr-table-scroll"><table>
        <thead><tr>{columns.map(col => <th key={col} scope="col">{col}</th>)}</tr></thead>
        <tbody>{visible.map(render)}</tbody>
      </table></div>}
    <footer className="hr-row hr-pagination">
      <label>Rows per page <select value={size} onChange={e => { setSize(Number(e.target.value)); setPage(0); }}>
        {[10, 20, 50].map(n => <option key={n}>{n}</option>)}
      </select></label>
      <div className="hr-buttons">
        <button aria-label="Previous page" disabled={!current} onClick={() => setPage(current - 1)}><ChevronLeft size={16} /></button>
        <span>Page {current + 1} of {pages}</span>
        <button aria-label="Next page" disabled={current + 1 === pages} onClick={() => setPage(current + 1)}><ChevronRight size={16} /></button>
      </div>
    </footer>
  </>;
}
