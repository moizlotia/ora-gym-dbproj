// CUSTOMER DETAILS: edit a customer and see all their history in one place
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { query, money, time } from '../../../lib/db';
import Flash from '../../../components/Flash';
import Badge from '../../../components/Badge';
import { updateCustomer } from '../actions';

export const dynamic = 'force-dynamic';

export default async function CustomerDetailsPage({ params, searchParams }) {
  const { id } = await params;
  const flash = await searchParams;

  const [customer] = await query('SELECT * FROM customer WHERE customer_id = $1', [id]);
  if (!customer) notFound();

  const [totals] = await query(
    'SELECT gym_paid, padel_paid, total_paid FROM vw_customer_total_paid WHERE customer_id = $1', [id]);
  const memberships = await query(
    'SELECT * FROM vw_membership_details WHERE customer_id = $1 ORDER BY start_date DESC', [id]);
  const bookings = await query(
    'SELECT * FROM court_booking WHERE customer_id = $1 ORDER BY booking_date DESC, start_time', [id]);
  const payments = await query(
    'SELECT * FROM vw_payment_details WHERE customer_id = $1 ORDER BY payment_id DESC', [id]);

  return (
    <>
      <p><Link href="/customers">&larr; All customers</Link></p>
      <h1>{customer.first_name} {customer.last_name}</h1>
      <p className="subtitle">Customer #{customer.customer_id}, registered {customer.registration_date}</p>
      <Flash params={flash} />

      <div className="stats">
        <div className="stat"><div className="stat-label">Paid for gym</div><div className="stat-value">{money(totals.gym_paid)}</div></div>
        <div className="stat"><div className="stat-label">Paid for padel</div><div className="stat-value">{money(totals.padel_paid)}</div></div>
        <div className="stat"><div className="stat-label">Total paid</div><div className="stat-value">{money(totals.total_paid)}</div></div>
        <div className="stat"><div className="stat-label">Court bookings</div><div className="stat-value">{bookings.length}</div></div>
      </div>

      <div className="card">
        <h2>Edit details</h2>
        <form action={updateCustomer}>
          <input type="hidden" name="customer_id" value={customer.customer_id} />
          <div className="form-grid">
            <label>First name *<input name="first_name" required defaultValue={customer.first_name} /></label>
            <label>Last name *<input name="last_name" required defaultValue={customer.last_name} /></label>
            <label>Phone *<input name="phone" required defaultValue={customer.phone} /></label>
            <label>Email<input name="email" type="email" defaultValue={customer.email || ''} /></label>
            <label>Address<input name="address" defaultValue={customer.address || ''} /></label>
            <label>Date of birth<input name="date_of_birth" type="date" defaultValue={customer.date_of_birth || ''} /></label>
            <label>Gender
              <select name="gender" defaultValue={customer.gender || ''}>
                <option value="">Not given</option>
                <option>Male</option><option>Female</option><option>Other</option>
              </select>
            </label>
          </div>
          <div className="form-actions"><button type="submit">Save changes</button></div>
        </form>
      </div>

      <div className="card">
        <h2>Memberships</h2>
        {memberships.length === 0 ? <p className="empty">No memberships (padel guest).</p> : (
          <table>
            <thead><tr><th>Plan</th><th>Package</th><th>Trainer</th><th>Locker</th><th>Start</th><th>End</th><th>Status</th></tr></thead>
            <tbody>
              {memberships.map((m) => (
                <tr key={m.membership_id}>
                  <td>{m.plan_name}</td><td>{m.package_name || '-'}</td><td>{m.trainer_name || '-'}</td>
                  <td>{m.locker_number || '-'}</td><td>{m.start_date}</td><td>{m.end_date}</td>
                  <td><Badge value={m.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="grid-2">
        <div className="card">
          <h2>Court bookings</h2>
          {bookings.length === 0 ? <p className="empty">No bookings.</p> : (
            <table>
              <thead><tr><th>Date</th><th>Court</th><th>Time</th><th>Status</th></tr></thead>
              <tbody>
                {bookings.map((b) => (
                  <tr key={b.booking_id}>
                    <td>{b.booking_date}</td><td>{b.court_number}</td>
                    <td>{time(b.start_time)} - {time(b.end_time)}</td><td><Badge value={b.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className="card">
          <h2>Payments</h2>
          {payments.length === 0 ? <p className="empty">No payments.</p> : (
            <table>
              <thead><tr><th>For</th><th>Amount</th><th>Method</th><th>Status</th></tr></thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.payment_id}>
                    <td>{p.payment_for}</td><td>{money(p.amount)}</td><td>{p.payment_method}</td>
                    <td><Badge value={p.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </>
  );
}
