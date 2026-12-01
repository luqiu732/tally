import { useRef } from "react";
import { DEMO_TODAY } from "./invoices.ts";
import {
  STATUS_LABELS, filterRows, formatLongDate, formatMoney, formatShortDate, summarizeCustomers, summarizeRows,
  type DateRangeFilter, type InvoiceFilter, type InvoiceRow,
} from "./invoice-helpers.ts";

const statuses = ["paid", "open", "overdue"] as const;
const isoToday = DEMO_TODAY.toISOString().slice(0, 10);

function Search({ label, query, onSearch }: { label: string; query: string; onSearch: (value: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="chip search" onClick={() => input.current?.focus()}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <path d="m10.5 10.5 3 3" stroke="currentColor" strokeWidth="1.4" />
      </svg>
      <input ref={input} type="search" placeholder={label} aria-label={label} autoComplete="off" value={query}
        onChange={(event) => onSearch(event.currentTarget.value)} onKeyDown={(event) => {
          if (event.key === "Escape" && query) {
            event.preventDefault();
            onSearch("");
          }
        }} />
      <button type="button" className="clear-btn" aria-label="Clear search" hidden={!query}
        onClick={() => { onSearch(""); input.current?.focus(); }}>×</button>
    </div>
  );
}

function Empty({ message, action, onReset }: { message: string; action: string; onReset: () => void }) {
  return (
    <div className="empty">
      <p>{message}</p>
      <button type="button" className="link-button" onClick={onReset}>{action}</button>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return <div className="stat"><span>{label}</span><strong>{value}</strong></div>;
}

function Check() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="m3.5 8.5 3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Invoices({ rows, filter, onFilter, onReset, onCreate, onSelect }: {
  rows: InvoiceRow[];
  filter: InvoiceFilter;
  onFilter: (filter: InvoiceFilter) => void;
  onReset: () => void;
  onCreate: () => void;
  onSelect: (number: string) => void;
}) {
  const range = summarizeRows(filterRows(rows, { ...filter, status: "all", query: "" }));
  const visible = filterRows(rows, filter);
  return (
    <section aria-labelledby="invoices-title">
      <div className="heading">
        <div>
          <h1 id="invoices-title">Invoices</h1>
          <p className="subtitle">{DEMO_TODAY.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" })}</p>
        </div>
        <button type="button" className="button" onClick={onCreate}>
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
          New invoice
        </button>
      </div>
      <section className="stats" aria-label="Invoice totals">
        {statuses.map((status) => {
          const active = filter.status === status;
          return (
            <button key={status} type="button" className={`stat${active ? " is-active" : ""}`} aria-pressed={active}
              onClick={() => onFilter({ ...filter, status: active ? "all" : status })}>
              <span>{STATUS_LABELS[status]}</span><strong>{formatMoney(range.byStatus[status].totalCents)}</strong>
            </button>
          );
        })}
      </section>
      <div className="filters">
        <nav className="segments" id="segments" aria-label="Status">
          {(["all", ...statuses] as const).map((status) => (
            <a key={status} href="#" aria-current={filter.status === status ? "true" : undefined}
              onClick={(event) => { event.preventDefault(); onFilter({ ...filter, status }); }}>
              {status === "all" ? "All" : STATUS_LABELS[status]}<b>{status === "all" ? range.count : range.byStatus[status].count}</b>
            </a>
          ))}
        </nav>
        <label className="chip date-chip">
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <rect x="2.5" y="3.5" width="11" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="1.4" />
            <path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
          <select aria-label="Date range" value={filter.dateRange}
            onChange={(event) => onFilter({ ...filter, dateRange: event.currentTarget.value as DateRangeFilter })}>
            <option value="nov">Nov 1 – Nov 30</option>
            <option value="nov-first">Nov 1 – Nov 15</option>
            <option value="nov-second">Nov 16 – Nov 30</option>
            <option value="all">All dates</option>
          </select>
        </label>
        <Search label="Search invoices" query={filter.query} onSearch={(query) => onFilter({ ...filter, query })} />
      </div>
      <section className="list" aria-label="Invoices">
        <div className="head"><span>Invoice</span><span>Customer</span><span>Status</span><span>Date</span><span>Receipt</span><span>Amount</span></div>
        <div id="rows">
          {visible.map(({ invoice, status }) => {
            const recent = invoice.paidOn === isoToday;
            const date = invoice.paidOn
              ? recent ? "Paid today" : `Paid ${formatShortDate(invoice.paidOn)}`
              : `Due ${formatShortDate(invoice.dueOn)}`;
            return (
              <a key={invoice.number} className={recent ? "row recent" : "row"} href="#"
                onClick={(event) => { event.preventDefault(); onSelect(invoice.number); }}>
                <span className="number">{invoice.number}</span>
                <span className="customer"><small>{invoice.number}</small>{invoice.customer}</span>
                <span className="status"><span className={`pill ${status}`}>{STATUS_LABELS[status]}</span></span>
                <span className="date">{date}</span>
                <span className="receipt">{invoice.receiptSent ? <><Check />Receipt sent</> : "—"}</span>
                <span className="amount">{formatMoney(invoice.amountCents)}</span>
                <span className="meta">{invoice.receiptSent ? <><Check />{date} · Receipt sent</> : date}</span>
              </a>
            );
          })}
          {!visible.length && (
            <Empty message={filter.status === "overdue" && !filter.query.trim()
              ? "No overdue invoices in this period." : "No invoices match the current filters."}
              action="Reset filters" onReset={onReset} />
          )}
        </div>
      </section>
    </section>
  );
}

export function Customers({ rows, query, onSearch, onSelect }: {
  rows: InvoiceRow[];
  query: string;
  onSearch: (query: string) => void;
  onSelect: (customer: string) => void;
}) {
  const customers = summarizeCustomers(rows);
  const { byStatus } = summarizeRows(rows);
  const needle = query.trim().toLowerCase();
  const visible = customers.filter(({ customer, email }) =>
    customer.toLowerCase().includes(needle) || (email ?? "").toLowerCase().includes(needle),
  );

  return (
    <section aria-labelledby="customers-title">
      <div className="heading">
        <div>
          <h1 id="customers-title">Customers</h1>
          <p className="subtitle">{customers.length} active customers</p>
        </div>
      </div>
      <section className="stats" aria-label="Customer totals">
        <Stat label="Customers" value={customers.length} />
        <Stat label="Collected" value={formatMoney(byStatus.paid.totalCents)} />
        <Stat label="Outstanding" value={formatMoney(byStatus.open.totalCents + byStatus.overdue.totalCents)} />
      </section>
      <div className="filters"><Search label="Search customers" query={query} onSearch={onSearch} /></div>
      <section className="list customers-list" aria-label="Customers">
        <div className="head customers-head"><span>Customer</span><span>Invoices</span><span>Paid</span><span>Outstanding</span><span>Total</span></div>
        {visible.map((entry) => {
          const invoiceLabel = `${entry.invoiceCount} ${entry.invoiceCount === 1 ? "invoice" : "invoices"}`;
          const paid = formatMoney(entry.paidCents);
          const outstanding = formatMoney(entry.outstandingCents);
          return (
            <a key={entry.customer} className="row customer-row" href="#"
              onClick={(event) => { event.preventDefault(); onSelect(entry.customer); }}>
              <span className="cust-main">
                <span className="cust-name">{entry.customer}</span>
                {entry.email && <span className="cust-email">{entry.email}</span>}
              </span>
              <span className="cust-count">{invoiceLabel}</span>
              <span className="cust-paid">{paid}</span>
              <span className="cust-outstanding">
                {outstanding}
                {entry.overdueCount > 0 && <span className="pill overdue">{entry.overdueCount} overdue</span>}
              </span>
              <span className="cust-total">{formatMoney(entry.totalCents)}</span>
              <span className="cust-meta">{invoiceLabel} · Paid {paid} · Open {outstanding}</span>
            </a>
          );
        })}
        {!visible.length && <Empty message="No customers match that search." action="Reset search" onReset={() => onSearch("")} />}
      </section>
    </section>
  );
}

export function Reports({ rows, onExport }: { rows: InvoiceRow[]; onExport: () => void }) {
  const summary = summarizeRows(rows);
  const top = summarizeCustomers(rows).slice(0, 5);
  const maximum = top[0]?.totalCents ?? 0;
  const share = (cents: number) => summary.totalCents === 0 ? 0 : cents / summary.totalCents * 100;
  return (
    <section aria-labelledby="reports-title">
      <div className="heading">
        <div>
          <h1 id="reports-title">Reports</h1>
          <p className="subtitle">Summary as of {formatLongDate(isoToday)} · {summary.count} invoices</p>
        </div>
        <button type="button" className="button button-secondary" onClick={onExport}>
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.5v7.5m0 0-3-3m3 3 3-3M3 12.5h10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
          Export CSV
        </button>
      </div>
      <section className="stats stats-4" aria-label="Report summary">
        <Stat label="Total invoiced" value={formatMoney(summary.totalCents)} />
        <Stat label="Collection rate" value={`${summary.collectionRate}%`} />
        <Stat label="Receipts sent" value={`${summary.receiptsSent} / ${summary.count}`} />
        <Stat label="Average invoice" value={formatMoney(summary.averageCents)} />
      </section>
      <div className="report-grid">
        <section className="card" aria-labelledby="breakdown-title">
          <div className="card-head"><h2 id="breakdown-title">Status breakdown</h2><span>{summary.count} total invoices</span></div>
          <div className="bar-track" aria-hidden="true">
            {statuses.map((status) => (
              <span key={status} className={`bar-seg ${status}`} style={{ width: `${share(summary.byStatus[status].totalCents).toFixed(2)}%` }} />
            ))}
          </div>
          <div className="breakdown-list">
            {statuses.map((status) => {
              const { count, totalCents } = summary.byStatus[status];
              return (
                <div className="breakdown-row" key={status}>
                  <span className="breakdown-label">
                    <span className={`pill ${status}`}>{STATUS_LABELS[status]}</span>
                    <span className="muted">{count} {count === 1 ? "invoice" : "invoices"}</span>
                  </span>
                  <span className="breakdown-value">
                    <strong>{formatMoney(totalCents)}</strong><span className="muted">{Math.round(share(totalCents))}%</span>
                  </span>
                </div>
              );
            })}
          </div>
        </section>
        <section className="card" aria-labelledby="top-customers-title">
          <div className="card-head"><h2 id="top-customers-title">Top customers</h2><span>By total invoiced</span></div>
          <div className="top-customers-list">
            {top.map(({ customer, totalCents, invoiceCount }) => (
              <div className="top-customer" key={customer}>
                <div className="top-customer-row">
                  <span className="top-customer-name">{customer}</span>
                  <span className="top-customer-amount">{formatMoney(totalCents)}</span>
                </div>
                <div className="mini-bar-row">
                  <div className="mini-bar-track"><span className="mini-bar-fill" style={{ width: `${maximum ? Math.round(totalCents / maximum * 100) : 0}%` }} /></div>
                  <span className="muted">{invoiceCount} {invoiceCount === 1 ? "invoice" : "invoices"}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </section>
  );
}
