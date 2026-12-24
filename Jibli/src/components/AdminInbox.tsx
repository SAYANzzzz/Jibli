import { useState } from "react";
import type { Order } from "../api";
import type { CustomerRequest } from "../customerRequests";
import type { PaymentOrder } from "../payments";
import { STATUS_LABELS } from "../orderStatus";

export type InboxSource<T> = { rows: T[]; loading: boolean; error: string };
type Entry = { id: string; kind: string; customer: string; title: string; status: string; created: string; queue: string; search: string };

function searchable(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export default function AdminInbox({ products, payments, requests, lastUpdated }: {
  products: InboxSource<Order>; payments: InboxSource<PaymentOrder>; requests: InboxSource<CustomerRequest>; lastUpdated: string;
}) {
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState("");
  const [limit, setLimit] = useState(10);
  const sources = [
    { label: "Product orders", source: products, queue: "#admin-new" },
    { label: "Payments & digital orders", source: payments, queue: "#d17-review" },
    { label: "Website & WhatsApp requests", source: requests, queue: "#admin-requests" },
  ];
  const entries: Entry[] = [
    ...products.rows.map((order) => ({
      id: order.id, kind: "Product", customer: order.profiles?.full_name || order.profiles?.email || "Unknown customer",
      title: order.items.map((item) => item.product_name || item.shop).join(", ") || "Product order",
      status: STATUS_LABELS[order.status] || order.status.replaceAll("_", " "), created: order.created_at,
      queue: order.status === "new_request" ? "#admin-new" : ["waiting_confirmation", "price_confirmed"].includes(order.status) ? "#admin-waiting" : "#admin-managed",
      search: [order.id, order.profiles?.full_name, order.profiles?.email, order.profiles?.phone,
        ...order.items.flatMap((item) => [item.product_name, item.product_link])].join(" "),
    })),
    ...payments.rows.map((order) => ({ id: order.id, kind: "Payment", customer: order.phone,
      title: order.title, status: order.status.replaceAll("_", " "), created: order.created_at, queue: "#d17-review",
      search: [order.id, order.title, order.phone, order.authorization].join(" ") })),
    ...requests.rows.map((request) => ({ id: request.id, kind: "Enquiry", customer: request.customer_name || request.phone,
      title: request.title, status: request.status.replaceAll("_", " "), created: request.created_at, queue: "#admin-requests",
      search: [request.id, request.customer_name, request.phone, request.title, request.details].join(" ") })),
  ].sort((a, b) => Date.parse(b.created) - Date.parse(a.created) || a.id.localeCompare(b.id));
  const query = searchable(search.trim().replace(/^#/, ""));
  const filtered = entries.filter((entry) => (!kind || entry.kind === kind) && (!query || searchable(entry.search).includes(query)
    || (query.replace(/\D/g, "").length >= 8 && entry.search.replace(/\D/g, "").includes(query.replace(/\D/g, "")))));
  const incomplete = sources.some(({ source }) => source.loading || source.error);

  return <section className="simpleAdminPanel adminInbox" id="admin-inbox" aria-labelledby="admin-inbox-title">
    <div className="tableTop"><div><h2 id="admin-inbox-title">All orders & requests</h2>
      <p>Saved website orders appear here before you confirm a price or receive a WhatsApp message.</p></div></div>
    <div className="adminInboxSources">
      {sources.map(({ label, source, queue }) => <a href={queue} key={label}>
        <strong>{source.loading ? "Loading…" : source.error ? "Unavailable" : source.rows.length}</strong><span>{label}</span>
      </a>)}
    </div>
    {sources.filter(({ source }) => source.error).map(({ label, source }) => <p role="alert" className="noticeBox warning" key={label}>
      <strong>{label}:</strong> {source.error} {source.rows.length > 0 && "Showing the last loaded records."}
    </p>)}
    <div className="adminInboxFilters">
      <label>Find any order or request<input type="search" value={search} onChange={(event) => { setSearch(event.target.value); setLimit(10); }} placeholder="Reference, customer, phone or product" /></label>
      <label>Order category<select value={kind} onChange={(event) => { setKind(event.target.value); setLimit(10); }}>
        <option value="">All categories</option><option>Product</option><option>Payment</option><option>Enquiry</option>
      </select></label>
      {(search || kind) && <button type="button" className="outlineBtn" onClick={() => { setSearch(""); setKind(""); setLimit(10); }}>Clear inbox filters</button>}
    </div>
    <p className="adminInboxStatus" role="status">{filtered.length} matching records{incomplete ? " · Some sections are still loading or unavailable" : ""}
      {lastUpdated && ` · Product orders checked ${new Date(lastUpdated).toLocaleTimeString("en-GB", { timeZone: "Africa/Tunis" })}`}</p>
    <div className="adminInboxList">{filtered.slice(0, limit).map((entry) => <article key={`${entry.kind}-${entry.id}`}>
      <div><strong>#{entry.id.slice(0, 8).toUpperCase()}</strong><span>{entry.kind} · {entry.status}</span></div>
      <div><strong>{entry.customer}</strong><span>{entry.title}</span></div>
      <div><time dateTime={entry.created}>{new Date(entry.created).toLocaleString("en-GB", { timeZone: "Africa/Tunis" })}</time><a href={entry.queue}>View queue</a></div>
    </article>)}</div>
    {!filtered.length && <p>{incomplete ? "Waiting for all sections to load. Check any errors above." : entries.length ? "No records match these filters. Clear the filters to see all orders." : "No saved orders or requests yet."}</p>}
    {filtered.length > limit && <div className="adminLoadMore"><span>Showing {Math.min(limit, filtered.length)} of {filtered.length} records</span>
      <button type="button" className="outlineBtn" onClick={() => setLimit((value) => value + 20)}>Show more records</button></div>}
  </section>;
}
