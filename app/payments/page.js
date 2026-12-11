// PAYMENTS: record payments for memberships and court bookings, update their status
import Link from 'next/link';
import { query, money, time } from '../../lib/db';
import Flash from '../../components/Flash';
import Badge from '../../components/Badge';
import { recordPayment, updatePaymentStatus } from './actions';

export const dynamic = 'force-dynamic';

const STATUSES = ['Pending', 'In Clearing', 'Cleared', 'Rejected', 'Reversed', 'Overdue'];

export default async function PaymentsPage({ searchParams }) {
  const params = await searchParams;
  const status = params?.status || '';

  // READ: all payments with the customer they belong to (from the view)
  const payments = await query(
    `SELECT * FROM vw_payment_details
     WHERE $1 = '' OR status = $1
     ORDER BY payment_id DESC`,
    [status]
  );

  // Drop-down options: current memberships and court bookings not yet paid
  const memberships = await query(
    `SELECT membership_id, customer_name, plan_name, package_name, fee
     FROM vw_membership_details
     WHERE status IN ('Active', 'Frozen')
     ORDER BY customer_name`);
  const unpaidBookings = await query(
    `SELECT b.booking_id, c.first_name || ' ' || c.last_name AS customer_name,
            b.booking_date, b.court_number, b.start_time
     FROM court_booking b
     JOIN customer c ON b.customer_id = c.customer_id
     WHERE b.status <> 'Cancelled'
       AND NOT EXISTS (SELECT 1 FROM payment p WHERE p.booking_id = b.booking_id)
     ORDER BY b.booking_date, b.start_time`);
  const receptionists = await query(
    `SELECT staff_id, first_name || ' ' || last_name AS name
     FROM staff WHERE role = 'Receptionist' ORDER BY first_name`);

  return (
    <>
      <h1>Payments</h1>
      <p className="subtitle">Cash, POS machine and online payments for the gym and padel</p>
      <Flash params={params} />

      <div className="card">
        <h2>Record a payment</h2>
        <form action={recordPayment}>
          <div className="form-grid">
            <label>Payment for *
              <select name="for" required defaultValue="">
                <option value="" disabled>Choose a membership or booking</option>
                <optgroup label="Memberships">
                  {memberships.map((m) => (
                    <option key={m.membership_id} value={`m:${m.membership_id}`}>
                      {m.customer_name} - {m.plan_name}{m.package_name ? ` + ${m.package_name}` : ''} ({money(m.fee)})
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Court bookings (unpaid)">
                  {unpaidBookings.map((b) => (
                    <option key={b.booking_id} value={`b:${b.booking_id}`}>
                      {b.customer_name} - Court {b.court_number}, {b.booking_date} {time(b.start_time)}
                    </option>
                  ))}
                </optgroup>
              </select>
            </label>
            <label>Amount (Rs) *<input name="amount" type="number" min="1" step="1" required /></label>
            <label>Method *
              <select name="payment_method" required defaultValue="Cash">
                <option>Cash</option><option>POS</option><option>Online</option>
              </select>
            </label>
            <label>Status *
              <select name="status" required defaultValue="Cleared">
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
            <label>Received by
              <select name="received_by" defaultValue="">
                <option value="">Online / not at desk</option>
                {receptionists.map((r) => <option key={r.staff_id} value={r.staff_id}>{r.name}</option>)}
              </select>
            </label>
            <label>Due date<input name="due_date" type="date" /></label>
          </div>
          <p className="hint">Leave the due date empty for today. The payment date is filled in automatically once the money is received.</p>
          <div className="form-actions"><button type="submit">Record payment</button></div>
        </form>
      </div>

      <div className="card">
        <form className="filters">
          <label>Status
            <select name="status" defaultValue={status}>
              <option value="">All</option>
              {STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
          <button type="submit" className="secondary">Filter</button>
          {status && <Link href="/payments" className="button secondary">Clear</Link>}
        </form>
        {payments.length === 0 ? <p className="empty">No payments found.</p> : (
          <table>
            <thead><tr><th>ID</th><th>Customer</th><th>For</th><th>Amount</th><th>Method</th><th>Due</th><th>Paid on</th><th>Received by</th><th>Status</th><th>Change status</th></tr></thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.payment_id}>
                  <td>{p.payment_id}</td>
                  <td><Link href={`/customers/${p.customer_id}`}>{p.customer_name}</Link></td>
                  <td>{p.payment_for}</td>
                  <td>{money(p.amount)}</td>
                  <td>{p.payment_method}</td>
                  <td>{p.due_date || '-'}</td>
                  <td>{p.payment_date || '-'}</td>
                  <td>{p.received_by_name || '-'}</td>
                  <td><Badge value={p.status} /></td>
                  <td>
                    <form action={updatePaymentStatus} className="actions">
                      <input type="hidden" name="payment_id" value={p.payment_id} />
                      <select name="status" defaultValue={p.status}>
                        {STATUSES.map((s) => <option key={s}>{s}</option>)}
                      </select>
                      <button type="submit" className="small secondary">Save</button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
