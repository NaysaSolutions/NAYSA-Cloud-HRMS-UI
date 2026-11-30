import React, { useEffect, useMemo, useState } from "react";
import { apiClient } from "@/NAYSA Cloud/Configuration/BaseURL.jsx";

/** Employee selection, scoped by all six filters and payroll frequency. */
export default function SearchTimesheetEmployee({ isOpen, filters = {}, rows = [], onClose }) {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { payFreq, branchCode, deptCode, positionCode, groupCode, empStatus, clientCode } = filters;
  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setSelected(null); setSearch(""); setError(""); setLoading(true);
    apiClient.post("/timesheet/selectionEmployees", { json_data: {
      payFreq, branchCode, deptCode, positionCode, groupCode, empStatus, clientCode,
    }}).then(({ data }) => {
      if (active) {
        if (data.success === false) throw new Error(data.message || "Employee selection failed.");
        setEmployees(Array.isArray(data.data) ? data.data : []);
      }
    }).catch((e) => { if (active) { setEmployees(rows); setError(e.response?.data?.message || e.message); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [isOpen, payFreq, branchCode, deptCode, positionCode, groupCode, empStatus, clientCode]);
  const visible = useMemo(() => {
    const seen = new Map();
    employees.forEach((r) => { if (r.empNo && !seen.has(r.empNo)) seen.set(r.empNo, r); });
    return [...seen.values()].filter((r) => `${r.empNo} ${r.empName} ${r.branchCode}`.toLowerCase().includes(search.trim().toLowerCase()));
  }, [employees, search]);
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(null); }}>
      <section role="dialog" aria-modal="true" aria-label="Search Timesheet Employee" className="flex w-full max-w-3xl flex-col overflow-hidden rounded-lg bg-white shadow-xl">
        <div className="flex items-center justify-between border-b px-4 py-3"><h2 className="font-semibold">Search Employee – Timesheet</h2><button type="button" onClick={() => onClose(null)} aria-label="Close">✕</button></div>
        <div className="p-3"><input autoFocus value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search employee number, name, or branch" className="w-full rounded border px-3 py-2 text-sm" />{error && <p className="mt-2 text-xs text-red-600">{error}</p>}</div>
        <div className="max-h-[420px] overflow-auto px-3"><table className="w-full text-left text-xs"><thead className="sticky top-0 bg-slate-100"><tr><th className="p-2">Employee No.</th><th className="p-2">Employee Name</th><th className="p-2">Branch</th><th className="p-2">Department</th></tr></thead><tbody>
          {visible.map((r) => <tr key={r.empNo} onDoubleClick={() => onClose(r)} onClick={() => setSelected(r)} className={`cursor-pointer border-b hover:bg-blue-50 ${selected?.empNo === r.empNo ? "bg-blue-100" : ""}`}><td className="p-2">{r.empNo}</td><td className="p-2">{r.empName}</td><td className="p-2">{r.branchCode}</td><td className="p-2">{r.deptCode}</td></tr>)}
          {!visible.length && <tr><td colSpan="4" className="p-6 text-center text-slate-500">{loading ? "Loading employees..." : "No matching employees."}</td></tr>}
        </tbody></table></div>
        <footer className="flex justify-end gap-2 border-t p-3"><button type="button" className="rounded border px-4 py-2" onClick={() => onClose(null)}>Cancel</button><button type="button" disabled={!selected} className="rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-40" onClick={() => onClose(selected)}>Select</button></footer>
      </section>
    </div>
  );
}
