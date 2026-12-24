import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "../api";
import { useDashboardRefresh } from "../useDashboardRefresh";
import type { CustomerRequest } from "../customerRequests";
import { requestWhatsappUrl } from "../customerRequests";
import { useTranslation } from "../i18n/useTranslation";
import type { InboxSource } from "./AdminInbox";

export default function CustomerRequests({ admin = false, refreshKey = 0, onSnapshot }: { admin?: boolean; refreshKey?: number; onSnapshot?: (source: InboxSource<CustomerRequest>) => void }) {
  const { language } = useTranslation();
  const title = admin ? "Website & WhatsApp requests" : language === "fr" ? "Mes demandes" : language === "ar" ? "طلباتي" : "My requests";
  const endpoint = admin ? "/admin/requests" : "/requests";
  const [rows, setRows] = useState<CustomerRequest[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [filter, setFilter] = useState("");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [manual, setManual] = useState({ customer_name: "", phone: "", title: "WhatsApp enquiry", details: "" });
  const [manualId, setManualId] = useState(() => crypto.randomUUID());
  useEffect(() => { onSnapshot?.({ rows, loading, error }); }, [onSnapshot, rows, loading, error]);
  const refresh = useCallback(async () => {
    try {
      const response = await apiFetch(endpoint);
      if (!Array.isArray(response.requests)) throw new Error("Could not load saved requests.");
      setRows(response.requests); setError("");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not load saved requests."); }
    finally { setLoading(false); }
  }, [endpoint]);
  useEffect(() => {
    let active = true;
    apiFetch(endpoint).then((response) => {
      if (!Array.isArray(response.requests)) throw new Error("Could not load saved requests.");
      if (active) { setRows(response.requests); setError(""); }
    }).catch((e) => { if (active) setError(e instanceof Error ? e.message : "Could not load saved requests."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [endpoint, refreshKey]);
  useDashboardRefresh(refresh, admin);
  async function update(row: CustomerRequest, status: CustomerRequest["status"]) {
    setBusy(row.id); setError("");
    try {
      const response = await apiFetch(`/admin/requests/${row.id}`, { method: "PATCH", body: JSON.stringify({ status, admin_note: notes[row.id] ?? row.admin_note ?? "" }) });
      setRows((current) => current.map((item) => item.id === row.id ? response.request : item));
    } catch (e) { setError(e instanceof Error ? e.message : "Could not update request."); }
    finally { setBusy(""); }
  }
  async function record(event: React.FormEvent) {
    event.preventDefault(); setBusy("manual"); setError("");
    try {
      await apiFetch("/admin/requests", { method: "POST", body: JSON.stringify({ ...manual, id: manualId, kind: "inquiry", phone: manual.phone.replace(/[\s()-]/g, "") }) });
      setManual({ customer_name: "", phone: "", title: "WhatsApp enquiry", details: "" });
      setManualId(crypto.randomUUID()); await refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not record request."); }
    finally { setBusy(""); }
  }
  return <section className="simpleAdminPanel" id={admin ? "admin-requests" : "website-requests"}>
    <div className="tableTop"><h2>{title}</h2><button type="button" className="outlineBtn" aria-label="Refresh saved requests" onClick={() => void refresh()}>↻</button></div>
    {admin && <><p>Saved enquiries awaiting availability and price confirmation. Payments remain in the D17 section.</p>
      <label>Find a saved request<input type="search" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Customer, phone, reference or product" /></label>
      <details><summary>Record a message received directly on WhatsApp</summary>
        <p>Direct WhatsApp chats do not sync automatically. Record the customer's request here.</p>
        <form className="invitationForm" onSubmit={record}>
          <label>Customer name<input maxLength={150} value={manual.customer_name} onChange={(e) => setManual({ ...manual, customer_name: e.target.value })} /></label>
          <label>Customer WhatsApp<input required type="tel" pattern="(?:\+?216)?[2459][0-9]{7}" value={manual.phone} onChange={(e) => setManual({ ...manual, phone: e.target.value.replace(/[\s()-]/g, "") })} /></label>
          <label>Request title<input required maxLength={250} value={manual.title} onChange={(e) => setManual({ ...manual, title: e.target.value })} /></label>
          <label>Request details<textarea required maxLength={12000} value={manual.details} onChange={(e) => setManual({ ...manual, details: e.target.value })} /></label>
          <button type="submit" className="primaryBtn" disabled={!!busy}>Save WhatsApp request</button>
        </form>
      </details></>}
    {loading && <p>Loading…</p>}
    {error && <p role="alert">{error}</p>}
    {!loading && !error && !rows.length && <p>{language === "fr" ? "Aucune demande enregistrée." : language === "ar" ? "لا توجد طلبات محفوظة." : "No saved requests yet."}</p>}
    <div className="simpleOrderList">{rows.filter((row) => [row.id, row.customer_name, row.phone, row.title, row.details].join(" ").toLowerCase().includes(filter.toLowerCase())).map((row) => <article key={row.id} className="simpleOrderCard" data-status={row.status}>
      <span className="badge">{row.status.replaceAll("_", " ")}</span><h3>{row.title}</h3>
      <p>#{row.id.slice(0, 8).toUpperCase()} — {new Date(row.created_at).toLocaleString(language, { timeZone: "Africa/Tunis" })}</p>
      {admin && <p>{row.customer_name} — {row.phone}</p>}
      <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{row.details}</p>
      {admin ? <>
        <label>Internal note<textarea maxLength={2000} value={notes[row.id] ?? row.admin_note ?? ""} onChange={(e) => setNotes({ ...notes, [row.id]: e.target.value })} /></label>
        <div className="d17Actions">{(["new_request", "contacted", "closed"] as const).map((status) => <button type="button" key={status} className="outlineBtn" disabled={!!busy} onClick={() => void update(row, status)}>{status === row.status ? "Save note" : status.replaceAll("_", " ")}</button>)}
        <a className="outlineBtn" href={`https://wa.me/${row.phone.replace(/\D/g, "")}?text=${encodeURIComponent(`Jibli request #${row.id.slice(0, 8).toUpperCase()}: ${row.title}`)}`} target="_blank" rel="noopener noreferrer">Reply on WhatsApp</a></div>
      </> : <a className="outlineBtn" href={requestWhatsappUrl(row)} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
    </article>)}</div>
  </section>;
}
