// MEMBERSHIPS: create memberships, freeze/unfreeze, see all memberships
import Link from 'next/link';
import { query, money } from '../../lib/db';
import Flash from '../../components/Flash';
import Badge from '../../components/Badge';
import { createMembership, freezeMembership, unfreezeMembership, deleteMembership } from './actions';

export const dynamic = 'force-dynamic';

export default async function MembershipsPage({ searchParams }) {
  const params = await searchParams;
  const status = params?.status || '';

  // READ: all memberships (optionally filtered by status) from the view
  const memberships = await query(
    `SELECT * FROM vw_membership_details
     WHERE $1 = '' OR status = $1
     ORDER BY membership_id DESC`,
    [status]
  );

  // Data for the drop-downs in the form
  const customers = await query(
    `SELECT customer_id, first_name || ' ' || last_name AS name, phone
     FROM customer ORDER BY first_name, last_name`);
  const plans = await query('SELECT plan_id, plan_name, price FROM membership_plan ORDER BY duration_days');
  const packages = await query('SELECT package_id, package_name, price FROM training_package ORDER BY price');
  const trainers = await query(
    `SELECT staff_id, first_name || ' ' || last_name AS name
     FROM staff WHERE role = 'Trainer' ORDER BY first_name`);
  const lockers = await query(
    `SELECT locker_id, locker_number FROM locker
     WHERE status = 'In Service'
       AND locker_id NOT IN (SELECT locker_id FROM membership
                             WHERE locker_id IS NOT NULL AND status IN ('Active', 'Frozen'))
     ORDER BY locker_number`);

  return (
    <>
      <h1>Memberships</h1>
      <p className="subtitle">Plans, training packages, trainers and lockers</p>
      <Flash params={params} />

      <div className="card">
        <h2>New membership</h2>
        <form action={createMembership}>
          <div className="form-grid">
            <label>Customer *
              <select name="customer_id" required defaultValue="">
                <option value="" disabled>Choose a customer</option>
                {customers.map((c) => <option key={c.customer_id} value={c.customer_id}>{c.name} ({c.phone})</option>)}
              </select>
            </label>
            <label>Plan *
              <select name="plan_id" required defaultValue="">
                <option value="" disabled>Choose a plan</option>
                {plans.map((p) => <option key={p.plan_id} value={p.plan_id}>{p.plan_name} - {money(p.price)}</option>)}
              </select>
            </label>
            <label>Training package
              <select name="package_id" defaultValue="">
                <option value="">None</option>
                {packages.map((p) => <option key={p.package_id} value={p.package_id}>{p.package_name} - {money(p.price)}</option>)}
              </select>
            </label>
            <label>Trainer (One-on-One only)
              <select name="trainer_id" defaultValue="">
                <option value="">None</option>
                {trainers.map((t) => <option key={t.staff_id} value={t.staff_id}>{t.name}</option>)}
              </select>
            </label>
            <label>Locker (Gold and above)
              <select name="locker_id" defaultValue="">
                <option value="">None</option>
                {lockers.map((l) => <option key={l.locker_id} value={l.locker_id}>{l.locker_number}</option>)}
              </select>
            </label>
            <label>Start date<input name="start_date" type="date" /></label>
          </div>
          <p className="hint">Leave the start date empty to start today. The end date is worked out from the plan.</p>
          <div className="form-actions"><button type="submit">Create membership</button></div>
        </form>
      </div>

      <div className="card">
        <form className="filters">
          <label>Status
            <select name="status" defaultValue={status}>
              <option value="">All</option><option>Active</option><option>Frozen</option><option>Expired</option>
            </select>
          </label>
          <button type="submit" className="secondary">Filter</button>
          {status && <Link href="/memberships" className="button secondary">Clear</Link>}
        </form>
        {memberships.length === 0 ? <p className="empty">No memberships found.</p> : (
          <table>
            <thead><tr><th>ID</th><th>Customer</th><th>Plan</th><th>Package</th><th>Trainer</th><th>Locker</th><th>Start</th><th>End</th><th>Fee</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {memberships.map((m) => (
                <tr key={m.membership_id}>
                  <td>{m.membership_id}</td>
                  <td><Link href={`/customers/${m.customer_id}`}>{m.customer_name}</Link></td>
                  <td>{m.plan_name}</td>
                  <td>{m.package_name || '-'}</td>
                  <td>{m.trainer_name || '-'}</td>
                  <td>{m.locker_number || '-'}</td>
                  <td>{m.start_date}</td>
                  <td>{m.end_date}</td>
                  <td>{money(m.fee)}</td>
                  <td><Badge value={m.status} />{m.status === 'Frozen' && <><br /><small>since {m.freeze_start_date}</small></>}</td>
                  <td className="actions">
                    {m.status === 'Active' && (
                      <form action={freezeMembership}>
                        <input type="hidden" name="membership_id" value={m.membership_id} />
                        <button type="submit" className="small secondary">Freeze</button>
                      </form>
                    )}
                    {m.status === 'Frozen' && (
                      <form action={unfreezeMembership}>
                        <input type="hidden" name="membership_id" value={m.membership_id} />
                        <button type="submit" className="small secondary">Unfreeze</button>
                      </form>
                    )}
                    <form action={deleteMembership}>
                      <input type="hidden" name="membership_id" value={m.membership_id} />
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
