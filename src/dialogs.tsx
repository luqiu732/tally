import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { DEMO_TODAY, type Invoice } from "./invoices.ts";
import { STATUS_LABELS, addDaysIso, formatLongDate, formatMoney, nextInvoiceNumber, parseAmountToCents, type InvoiceRow } from "./invoice-helpers.ts";

const isoToday = DEMO_TODAY.toISOString().slice(0, 10);

function Modal({ titleId, children, onClose }: {
  titleId: string;
  children: (close: () => void) => ReactNode;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current!;
    if (!dialog.open) dialog.showModal();
  }, []);

  const close = () => ref.current?.close();

  return (
    <dialog ref={ref} className="dialog" aria-labelledby={titleId} onClose={onClose}
      onClick={(event) => { if (event.target === event.currentTarget) close(); }}>
      {children(close)}
    </dialog>
  );
}

function DialogHeader({ title, titleId, number, onClose }: {
  title: string;
  titleId: string;
  number: string;
  onClose: () => void;
}) {
  return (
    <div className="dialog-head">
      <div><p className="dialog-eyebrow">{number}</p><h2 id={titleId}>{title}</h2></div>
      <button type="button" className="icon-close" onClick={onClose} aria-label="Close dialog">×</button>
    </div>
  );
}

export function InvoiceDetails({ row, onUpdate, onClose }: {
  row: InvoiceRow;
  onUpdate: (invoice: Invoice, message: string) => void;
  onClose: () => void;
}) {
  const { invoice, status } = row;
  const { number, paidOn, receiptSent } = invoice;
  const paidDate = paidOn ? formatLongDate(paidOn) : "Not yet paid";
  return (
    <Modal titleId="detail-title" onClose={onClose}>
      {(close) => (
        <>
          <DialogHeader title={invoice.customer} titleId="detail-title" number={number} onClose={close} />
          <div className="detail-summary">
            <span className={`pill ${status}`}>{STATUS_LABELS[status]}</span>
            <strong className="detail-amount">{formatMoney(invoice.amountCents)}</strong>
          </div>
          {invoice.memo && <p className="detail-memo">{invoice.memo}</p>}
          <dl className="detail-grid">
            <div><dt>Billing email</dt><dd>{invoice.email ?? "—"}</dd></div>
            <div><dt>Issued</dt><dd>{formatLongDate(invoice.issuedOn)}</dd></div>
            <div><dt>Due</dt><dd>{formatLongDate(invoice.dueOn)}</dd></div>
            <div><dt>Paid</dt><dd>{paidOn === isoToday ? `Today (${paidDate})` : paidDate}</dd></div>
            <div><dt>Receipt</dt><dd>{receiptSent ? "Sent" : "Not sent"}</dd></div>
          </dl>
          <div className="dialog-actions">
            {!paidOn && (
              <button type="button" className="button"
                onClick={() => onUpdate({ ...invoice, paidOn: isoToday }, `Marked ${number} as paid`)}>
                Mark as paid
              </button>
            )}
            {paidOn && !receiptSent && (
              <button type="button" className="button"
                onClick={() => onUpdate({ ...invoice, receiptSent: true }, `Receipt sent for ${number}`)}>
                Send receipt
              </button>
            )}
            {paidOn && (
              <button type="button" className="button button-ghost"
                onClick={() => onUpdate({ ...invoice, paidOn: null, receiptSent: false }, `Marked ${number} as unpaid`)}>
                Mark as unpaid
              </button>
            )}
            <button type="button" className="button button-ghost" onClick={close}>Close</button>
          </div>
        </>
      )}
    </Modal>
  );
}

export function NewInvoice({ invoices, onCreate, onClose }: {
  invoices: Invoice[];
  onCreate: (fields: Omit<Invoice, "number">) => void;
  onClose: () => void;
}) {
  const [error, setError] = useState("");
  const customers = [...new Set(invoices.map(({ customer }) => customer))].sort((a, b) => a.localeCompare(b));
  const customerInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    customerInput.current?.focus();
  }, []);

  function submit(event: FormEvent<HTMLFormElement>, close: () => void) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const value = (name: string) => String(fields.get(name) ?? "").trim();
    const customer = value("customer");
    const amountCents = parseAmountToCents(value("amount"));
    const dueOn = value("due");
    const email = value("email");
    const memo = value("memo");

    function showError(field: string, message: string) {
      setError(message);
      (form.elements.namedItem(field) as HTMLInputElement).focus();
    }

    if (!customer) return showError("customer", "Enter a customer name.");
    if (amountCents === null) return showError("amount", "Enter a valid positive dollar amount (for example, 1250.00).");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dueOn)) return showError("due", "Choose a valid due date.");

    close();
    onCreate({
      customer, amountCents, issuedOn: isoToday, dueOn, paidOn: null, receiptSent: false,
      ...(email ? { email } : {}),
      ...(memo ? { memo } : {}),
    });
  }

  return (
    <Modal titleId="new-dialog-title" onClose={onClose}>
      {(close) => (
        <form noValidate onSubmit={(event) => submit(event, close)}>
          <DialogHeader title="New invoice" titleId="new-dialog-title" number={nextInvoiceNumber(invoices)} onClose={close} />
          <div className="dialog-fields">
            <label className="field">
              <span>Customer</span>
              <input ref={customerInput} name="customer" list="customer-suggestions" placeholder="Acme Studio" required autoComplete="off" />
              <datalist id="customer-suggestions">{customers.map((name) => <option key={name} value={name} />)}</datalist>
            </label>
            <label className="field">
              <span>Billing email</span>
              <input name="email" type="email" placeholder="billing@acmestudio.com" autoComplete="off" />
            </label>
            <div className="field-row">
              <label className="field">
                <span>Amount (USD)</span>
                <input name="amount" inputMode="decimal" placeholder="1250.00" required autoComplete="off" />
              </label>
              <label className="field">
                <span>Due date</span>
                <input name="due" type="date" defaultValue={addDaysIso(isoToday, 14)} required />
              </label>
            </div>
            <label className="field">
              <span>Memo</span>
              <input name="memo" placeholder="Design & engineering sprint" autoComplete="off" />
            </label>
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="dialog-actions">
            <button type="button" className="button button-ghost" onClick={close}>Cancel</button>
            <button type="submit" className="button">Create invoice</button>
          </div>
        </form>
      )}
    </Modal>
  );
}
