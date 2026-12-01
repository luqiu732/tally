import { useEffect, useState } from "react";
import { DEMO_TODAY, invoices, type Invoice } from "./invoices.ts";
import { buildRows, formatCsv, nextInvoiceNumber, type InvoiceFilter } from "./invoice-helpers.ts";
import { Customers, Invoices, Reports } from "./views.tsx";
import { InvoiceDetails, NewInvoice } from "./dialogs.tsx";

const views = ["Invoices", "Customers", "Reports"] as const;
const defaultFilter: InvoiceFilter = { status: "all", dateRange: "nov", query: "" };

export function App() {
  const [view, setView] = useState<(typeof views)[number]>("Invoices");
  const [list, setList] = useState(invoices);
  const [filter, setFilter] = useState(defaultFilter);
  const [customerQuery, setCustomerQuery] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [selectedNumber, setSelectedNumber] = useState<string>();
  const [toast, setToast] = useState<{ message: string }>();
  const rows = buildRows(list, DEMO_TODAY);
  const selected = rows.find(({ invoice }) => invoice.number === selectedNumber);

  useEffect(() => {
    document.title = `${view} · tally`;
  }, [view]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(undefined), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  function createInvoice(fields: Omit<Invoice, "number">) {
    const number = nextInvoiceNumber(list);
    setList((current) => [{ ...fields, number }, ...current]);
    setFilter(defaultFilter);
    setView("Invoices");
    setIsCreating(false);
    setToast({ message: `Created ${number} for ${fields.customer}` });
  }

  function updateInvoice(invoice: Invoice, message: string) {
    setList((current) => current.map((item) => item.number === invoice.number ? invoice : item));
    setToast({ message });
  }

  function exportCsv() {
    const filename = "tally-invoices-2026-11.csv";
    const url = URL.createObjectURL(new Blob([formatCsv(rows)], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setToast({ message: `Exported ${filename}` });
  }

  return (
    <>
      <header className="topbar">
        <a className="brand" href="#invoices" onClick={(event) => {
          event.preventDefault();
          setView("Invoices");
          setFilter(defaultFilter);
          setCustomerQuery("");
        }}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect width="24" height="24" rx="6" fill="#0f766e" />
            <path d="M6.5 6.5v11M9.5 6.5v11M12.5 6.5v11M15.5 6.5v11M4.5 15.5l15-7" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" />
          </svg>
          tally
        </a>
        <nav className="nav" aria-label="Main">
          {views.map((name) => (
            <a key={name} href={`#${name.toLowerCase()}`} aria-current={view === name ? "page" : undefined}
              onClick={(event) => { event.preventDefault(); setView(name); }}>
              {name}
            </a>
          ))}
        </nav>
        <span className="avatar" aria-label="Mason Cole" title="Mason Cole">MC</span>
      </header>
      <main>
        {view === "Invoices" && (
          <Invoices rows={rows} filter={filter} onFilter={setFilter} onReset={() => setFilter(defaultFilter)}
            onCreate={() => setIsCreating(true)} onSelect={setSelectedNumber} />
        )}
        {view === "Customers" && (
          <Customers rows={rows} query={customerQuery} onSearch={setCustomerQuery} onSelect={(customer) => {
            setFilter({ status: "all", dateRange: "all", query: customer });
            setView("Invoices");
          }} />
        )}
        {view === "Reports" && <Reports rows={rows} onExport={exportCsv} />}
      </main>
      {selected && (
        <InvoiceDetails row={selected} onUpdate={updateInvoice} onClose={() => setSelectedNumber(undefined)} />
      )}
      {isCreating && <NewInvoice invoices={list} onCreate={createInvoice} onClose={() => setIsCreating(false)} />}
      <div className="toast" role="status" aria-live="polite" hidden={!toast}>{toast?.message}</div>
    </>
  );
}
