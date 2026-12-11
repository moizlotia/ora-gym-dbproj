// Connection to the PostgreSQL database on Supabase.
// The connection string comes from the DATABASE_URL environment variable
// (.env.local on your laptop, Environment Variables on Vercel).
import { Pool, types } from 'pg';

// Return DATE columns as plain 'YYYY-MM-DD' text instead of JavaScript Date
// objects, so dates never shift because of time zones.
types.setTypeParser(1082, (value) => value);

// One shared pool of connections, reused between requests
const globalForPg = globalThis;

const pool =
  globalForPg.pgPool ||
  new Pool({
    connectionString: process.env.DATABASE_URL,
    // Supabase requires SSL; a local PostgreSQL does not
    ssl: process.env.DATABASE_URL?.includes('supabase') ? { rejectUnauthorized: false } : false,
    max: 5,
  });

if (process.env.NODE_ENV !== 'production') globalForPg.pgPool = pool;

export default pool;

// Run a SQL statement with parameters ($1, $2, ...) and return the rows.
// Parameters are sent separately from the SQL text, which protects against
// SQL injection (Lecture 11).
export async function query(text, params = []) {
  const result = await pool.query(text, params);
  return result.rows;
}

// Read a form field; empty fields become NULL in the database
export function field(formData, name) {
  const value = formData.get(name);
  if (value === null) return null;
  const trimmed = String(value).trim();
  return trimmed === '' ? null : trimmed;
}

// Turn a PostgreSQL error into a short message for the screen.
// Messages from RAISE EXCEPTION in our triggers and procedures are already
// readable; constraint errors are mapped to plain English here.
export function cleanError(error) {
  const byConstraint = {
    uc_customer_phone: 'A customer with this phone number already exists.',
    uc_customer_email: 'A customer with this email already exists.',
    chk_customer_gender: 'Gender must be Male, Female or Other.',
    chk_booking_time: 'The end time must be after the start time.',
    chk_booking_court: 'ORA only has courts 1 and 2.',
    chk_payment_amount: 'The amount must be more than zero.',
    chk_payment_target: 'Choose either a membership or a court booking for this payment.',
    chk_membership_dates: 'The end date cannot be before the start date.',
    fk_membership_customer: 'This customer has memberships, so they cannot be deleted.',
    fk_booking_customer: 'This customer has court bookings, so they cannot be deleted.',
    fk_payment_membership: 'This membership has payments, so it cannot be deleted.',
    fk_payment_booking: 'This booking has a payment, so it cannot be deleted.',
  };
  if (error.constraint && byConstraint[error.constraint]) return byConstraint[error.constraint];
  if (error.code === '23502') return `Please fill in ${error.column?.replace('_', ' ') || 'all required fields'}.`;
  return error.message || 'Something went wrong.';
}

// Small display helpers used by the pages
export function money(value) {
  return 'Rs ' + Number(value || 0).toLocaleString('en-PK');
}

export function time(value) {
  return value ? String(value).slice(0, 5) : '';
}
