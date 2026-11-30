import React, { useState } from "react";
import { apiClient } from "@/NAYSA Cloud/Configuration/BaseURL.jsx";

/** Distinguishes timestamp-based attendance imports from legacy aggregate payroll uploads. */
export default function TimesheetUpload({ isOpen, onClose, onCompleted, payFreq, cutOff, userCode }) {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [mode, setMode] = useState("biometric");
  if (!isOpen) return null;
  const handlePreview = async () => {
    if (!file) return setError("Select an upload file.");
    setBusy(true); setError(""); setPreview(null);
    try {
      const form = new FormData(); form.append("file", file);
      const { data } = await apiClient.post("/timesheet/upload/preview", form);
      setPreview(data.data);
      if (data.data?.errors?.length) setError("Some rows have errors. Fix the source file before processing.");
    } catch (e) { setError(e.response?.data?.message || e.message); }
    finally { setBusy(false); }
  };
  const process = async () => {
    if (!preview?.rows?.length || preview.errors?.length) return;
    if (!window.confirm(`Import ${preview.count} attendance rows for cut-off ${cutOff}? Existing attendance will not be replaced.`)) return;
    setBusy(true); setError("");
    try {
      const { data } = await apiClient.post("/timesheet/upload/process", { payFreq, cutOff, userCode, rows: preview.rows });
      if (!data.success) throw new Error(data.message || "Import failed.");
      onCompleted?.();
    } catch (e) { setError(e.response?.data?.message || e.message); }
    finally { setBusy(false); }
  };
  return <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4" onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onClose(); }}>
    <section role="dialog" aria-modal="true" aria-label="Upload Timesheet" className="flex w-full max-w-5xl flex-col rounded-lg bg-white shadow-xl">
      <header className="flex items-center justify-between border-b p-4"><div><h2 className="font-semibold">Timesheet Upload / Processing</h2><p className="text-xs text-slate-500">Cut-Off {cutOff} · Payroll Frequency {payFreq}</p></div><button type="button" onClick={onClose} disabled={busy}>✕</button></header>
      <div className="space-y-3 p-4 text-sm">
        <div className="flex gap-3"><label className="flex items-center gap-1"><input type="radio" checked={mode === "biometric"} onChange={() => { setMode("biometric"); setPreview(null); }} /> Biometrics / Daily Time Logs</label><label className="flex items-center gap-1"><input type="radio" checked={mode === "paytime"} onChange={() => { setMode("paytime"); setPreview(null); }} /> Legacy Payroll Timesheet (OT1–OT25, LV1–LV15)</label></div>
        {mode === "biometric" ? <>
          <p className="text-xs text-slate-600">Supported columns: EMPNO, DATE, TIME_IN, TIME_OUT. Accepts CSV/TXT, or XLS/XLSX with the PhpSpreadsheet package installed. Date/time formats include YYYY-MM-DD HH:mm and DD/MM/YYYY HH:mm. The original VB.NET biometric six-column TXT layout is also recognized.</p>
          <input type="file" accept=".csv,.txt,.xls,.xlsx" onChange={(e) => { setFile(e.target.files?.[0] || null); setPreview(null); setError(""); }} className="block w-full rounded border p-2 text-xs" />
          <button type="button" onClick={handlePreview} disabled={busy || !file} className="rounded bg-blue-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-40">Preview File</button>
          {preview && <><p className="font-semibold">Valid: {preview.count} · Errors: {preview.errors.length}</p><div className="max-h-60 overflow-auto rounded border"><table className="w-full text-left text-xs"><thead className="sticky top-0 bg-slate-100"><tr>{["Row", "Emp No.", "Work Date", "Time In", "Time Out"].map((h) => <th key={h} className="px-2 py-2">{h}</th>)}</tr></thead><tbody>{preview.rows.slice(0, 100).map((r, i) => <tr key={i} className="border-t"><td className="p-2">{r.sourceRow}</td><td className="p-2">{r.empNo}</td><td className="p-2">{r.workDate}</td><td className="p-2">{r.timeIn || "—"}</td><td className="p-2">{r.timeOut || "—"}</td></tr>)}</tbody></table></div>{preview.count > 100 && <p className="text-xs text-slate-500">Showing first 100 rows of the preview.</p>}{preview.errors.length > 0 && <div className="max-h-28 overflow-auto rounded border border-red-200 p-2 text-xs text-red-700">{preview.errors.map((x, i) => <div key={i}>{x}</div>)}</div>}</>}
        </> : <div className="rounded border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">The VB.NET payroll-summary template is structurally different from daily biometric attendance. To prevent incorrect payroll results, import processing for OT1–OT25, LV1–LV15 and ND columns is intentionally disabled until an explicit payroll pay-item mapping is configured. Existing generated pay items can still be viewed and exported from the Timesheet page.</div>}
        {error && <div role="alert" className="rounded border border-red-200 bg-red-50 p-2 text-xs text-red-700">{error}</div>}
      </div>
      <footer className="flex justify-end gap-2 border-t p-4"><button type="button" onClick={onClose} disabled={busy} className="rounded border px-4 py-2 text-xs">Cancel</button><button type="button" onClick={process} disabled={busy || mode !== "biometric" || !preview?.rows?.length || preview?.errors?.length > 0} className="rounded bg-emerald-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-40">Process Attendance</button></footer>
    </section>
  </div>;
}
