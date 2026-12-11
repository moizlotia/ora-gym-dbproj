// COURT BOOKINGS: book padel courts for members or guests, see and cancel bookings
import Link from 'next/link';
import { query, time } from '../../lib/db';
import Flash from '../../components/Flash';
import Badge from '../../components/Badge';
import { getUser } from '../../lib/auth';
import { bookCourt, cancelBooking, deleteBooking } from './actions';

export const dynamic = 'force-dynamic';

export default async function BookingsPage({ searchParams }) {
  const params = await searchParams;
  const user = await getUser();
  const date = params?.date || '';

  // READ: bookings for the chosen date, or all upcoming bookings by default
  const bookings = await query(
    `SELECT b.booking_id, b.court_number, b.booking_date, b.start_time, b.end_time, b.status,
            c.customer_id, c.first_name || ' ' || c.last_name AS customer_name, c.phone,
            p.status AS payment_status
     FROM court_booking b
     JOIN customer c ON b.customer_id = c.customer_id
     LEFT JOIN payment p ON p.booking_id = b.booking_id
     WHERE ($1 = '' AND b.booking_date >= CURRENT_DATE)
        OR ($1 <> '' AND b.booking_date = $1::DATE)
     ORDER BY b.booking_date, b.start_time, b.court_number`,
    [date]
  );

  const customers = await query(
    `SELECT customer_id, first_name || ' ' || last_name AS name, phone
     FROM customer ORDER BY first_name, last_name`);

  return (
    <>
      <h1>Court Bookings</h1>
      <p className="subtitle">Padel courts 1 and 2, open to members and guests</p>
      <Flash params={params} />

      <div className="card">
        <h2>Book a court</h2>
        <form action={bookCourt}>
          <div className="form-grid">
            <label>Existing customer
              <select name="customer_id" defaultValue="">
                <option value="">New guest (fill in below)</option>
                {customers.map((c) => <option key={c.customer_id} value={c.customer_id}>{c.name} ({c.phone})</option>)}
              </select>
            </label>
            <label>Court *
              <select name="court_number" required defaultValue="1">
                <option value="1">Court 1</option><option value="2">Court 2</option>
              </select>
            </label>
            <label>Date *<input name="booking_date" type="date" required /></label>
            <label>Start time *<input name="start_time" type="time" required /></label>
            <label>End time *<input name="end_time" type="time" required /></label>
          </div>
          <p className="hint">New guest? Leave &quot;Existing customer&quot; as is and enter their details:</p>
          <div className="form-grid" style={{ marginTop: 8 }}>
            <label>Guest first name<input name="guest_first_name" /></label>
            <label>Guest last name<input name="guest_last_name" /></label>
            <label>Guest phone<input name="guest_phone" placeholder="03XXXXXXXXX" /></label>
          </div>
          <div className="form-actions"><button type="submit">Book court</button></div>
        </form>
      </div>

      <div className="card">
        <form className="filters">
          <label>Date<input name="date" type="date" defaultValue={date} /></label>
          <button type="submit" className="secondary">Show</button>
          {date && <Link href="/bookings" className="button secondary">Upcoming</Link>}
        </form>
        <h2>{date ? `Bookings on ${date}` : 'Upcoming bookings'}</h2>
        {bookings.length === 0 ? <p className="empty">No bookings.</p> : (
          <table>
            <thead><tr><th>ID</th><th>Date</th><th>Court</th><th>Time</th><th>Customer</th><th>Phone</th><th>Status</th><th>Payment</th><th></th></tr></thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b.booking_id}>
                  <td>{b.booking_id}</td>
                  <td>{b.booking_date}</td>
                  <td>Court {b.court_number}</td>
                  <td>{time(b.start_time)} - {time(b.end_time)}</td>
                  <td><Link href={`/customers/${b.customer_id}`}>{b.customer_name}</Link></td>
                  <td>{b.phone}</td>
                  <td><Badge value={b.status} /></td>
                  <td>{b.payment_status ? <Badge value={b.payment_status} /> : (user?.role === 'Manager' ? <Link href="/payments">Not paid</Link> : 'Not paid')}</td>
                  <td className="actions">
                    {b.status === 'Booked' && (
                      <form action={cancelBooking}>
                        <input type="hidden" name="booking_id" value={b.booking_id} />
                        <button type="submit" className="small secondary">Cancel</button>
                      </form>
                    )}
                    <form action={deleteBooking}>
                      <input type="hidden" name="booking_id" value={b.booking_id} />
                      <button type="submit" className="small danger">Delete</button>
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
