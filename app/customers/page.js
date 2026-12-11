// CUSTOMERS: search, add and delete members and padel guests
import Link from 'next/link';
import { query, money } from '../../lib/db';
import Flash from '../../components/Flash';
import Badge from '../../components/Badge';
import { addCustomer, deleteCustomer } from './actions';

export const dynamic = 'force-dynamic';

export default async function CustomersPage({ searchParams }) {
  const params = await searchParams;
  const search = params?.q || '';

  // READ: customers with their type and total paid (gym + padel)
  const customers = await query(
    `SELECT c.customer_id, c.first_name, c.last_name, c.phone, c.email, c.registration_date,
            CASE WHEN EXISTS (SELECT 1 FROM membership m
                              WHERE m.customer_id = c.customer_id
                                AND m.status IN ('Active', 'Frozen'))
                 THEN 'Member' ELSE 'Guest' END AS customer_type,
            t.total_paid
     FROM customer c
     JOIN vw_customer_total_paid t ON c.customer_id = t.customer_id
     WHERE c.first_name ILIKE $1 OR c.last_name ILIKE $1 OR c.phone LIKE $1
     ORDER BY c.customer_id DESC`,
    [`%${search}%`]
  );

  return (
    <>
      <h1>Customers</h1>
      <p className="subtitle">Gym members and padel guests</p>
      <Flash params={params} />

      <div className="card">
        <h2>Add a customer</h2>
        <form action={addCustomer}>
          <div className="form-grid">
            <label>First name *<input name="first_name" required /></label>
            <label>Last name *<input name="last_name" required /></label>
            <label>Phone *<input name="phone" required placeholder="03XXXXXXXXX" /></label>
            <label>Email<input name="email" type="email" /></label>
            <label>Address<input name="address" /></label>
            <label>Date of birth<input name="date_of_birth" type="date" /></label>
            <label>Gender
              <select name="gender" defaultValue="">
                <option value="">Not given</option>
                <option>Male</option><option>Female</option><option>Other</option>
              </select>
            </label>
          </div>
          <div className="form-actions"><button type="submit">Add customer</button></div>
        </form>
      </div>

      <div className="card">
        <form className="filters">
          <label>Search by name or phone<input name="q" defaultValue={search} /></label>
          <button type="submit" className="secondary">Search</button>
          {search && <Link href="/customers" className="button secondary">Clear</Link>}
        </form>
        {customers.length === 0 ? <p className="empty">No customers found.</p> : (
          <table>
            <thead><tr><th>ID</th><th>Name</th><th>Phone</th><th>Email</th><th>Type</th><th>Total paid</th><th>Registered</th><th></th></tr></thead>
            <tbody>
              {customers.map((c) => (
                <tr key={c.customer_id}>
                  <td>{c.customer_id}</td>
                  <td>{c.first_name} {c.last_name}</td>
                  <td>{c.phone}</td>
                  <td>{c.email}</td>
                  <td><Badge value={c.customer_type} /></td>
                  <td>{money(c.total_paid)}</td>
                  <td>{c.registration_date}</td>
                  <td className="actions">
                    <Link href={`/customers/${c.customer_id}`} className="button small secondary">View / edit</Link>
                    <form action={deleteCustomer}>
                      <input type="hidden" name="customer_id" value={c.customer_id} />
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
