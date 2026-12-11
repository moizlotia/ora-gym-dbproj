// DASHBOARD: today's overview for the front desk
import { query, money, time } from '../lib/db';
import Badge from '../components/Badge';
import Flash from '../components/Flash';
import { getUser } from '../lib/auth';

export const dynamic = 'force-dynamic';

export default async function Dashboard({ searchParams }) {
  const params = await searchParams;
  const user = await getUser();
  const isManager = user?.role === 'Manager';

  // Bring statuses up to date first (expire memberships, mark overdue payments)
  await query('CALL refresh_statuses()');

  const [stats] = await query(`
    SELECT
      (SELECT COUNT(*) FROM membership WHERE status = 'Active') AS active_members,
      (SELECT COUNT(*) FROM vw_todays_bookings) AS todays_bookings,
      (SELECT COALESCE(SUM(amount), 0) FROM vw_overdue_payments) AS overdue_amount,
      (SELECT COALESCE(SUM(amount), 0) FROM payment
        WHERE status = 'Cleared'
          AND EXTRACT(MONTH FROM payment_date) = EXTRACT(MONTH FROM CURRENT_DATE)
          AND EXTRACT(YEAR FROM payment_date) = EXTRACT(YEAR FROM CURRENT_DATE)) AS revenue_this_month
  `);

  const expiring = await query('SELECT * FROM vw_expiring_memberships ORDER BY end_date');
  const overdue = await query('SELECT * FROM vw_overdue_payments ORDER BY days_overdue DESC');
  const bookings = await query('SELECT * FROM vw_todays_bookings ORDER BY start_time, court_number');

  return (
    <>
      <h1>Dashboard</h1>
      <p className="subtitle">Today at ORA Gym &amp; Padel</p>
      <Flash params={params} />

      <div className="stats">
        <div className="stat"><div className="stat-label">Active members</div><div className="stat-value">{stats.active_members}</div></div>
        <div className="stat"><div className="stat-label">Court bookings today</div><div className="stat-value">{stats.todays_bookings}</div></div>
        <div className="stat"><div className="stat-label">Overdue payments</div><div className="stat-value">{money(stats.overdue_amount)}</div></div>
        {/* revenue is only shown to the manager */}
        {isManager && <div className="stat"><div className="stat-label">Revenue this month</div><div className="stat-value">{money(stats.revenue_this_month)}</div></div>}
      </div>

      <div className="grid-2">
        <div className="card">
          <h2>Memberships expiring this week</h2>
          {expiring.length === 0 ? <p className="empty">None this week.</p> : (
            <table>
              <thead><tr><th>Customer</th><th>Phone</th><th>Plan</th><th>Ends</th><th>Days left</th></tr></thead>
              <tbody>
                {expiring.map((m) => (
                  <tr key={m.membership_id}>
                    <td>{m.customer_name}</td><td>{m.phone}</td><td>{m.plan_name}</td>
                    <td>{m.end_date}</td><td>{m.days_left}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="card">
          <h2>Overdue payments</h2>
          {overdue.length === 0 ? <p className="empty">No overdue payments.</p> : (
            <table>
              <thead><tr><th>Customer</th><th>For</th><th>Amount</th><th>Due</th><th>Days late</th></tr></thead>
              <tbody>
                {overdue.map((p) => (
                  <tr key={p.payment_id}>
                    <td>{p.customer_name}<br /><small>{p.phone}</small></td><td>{p.payment_for}</td>
                    <td>{money(p.amount)}</td><td>{p.due_date}</td><td>{p.days_overdue}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="card">
        <h2>Today&apos;s court bookings</h2>
        {bookings.length === 0 ? <p className="empty">No bookings today.</p> : (
          <table>
            <thead><tr><th>Court</th><th>Time</th><th>Customer</th><th>Phone</th><th>Type</th><th>Status</th></tr></thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b.booking_id}>
                  <td>Court {b.court_number}</td><td>{time(b.start_time)} - {time(b.end_time)}</td>
                  <td>{b.customer_name}</td><td>{b.phone}</td>
                  <td><Badge value={b.customer_type} /></td><td><Badge value={b.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
