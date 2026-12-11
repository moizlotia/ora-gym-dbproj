'use server';
// Form actions for the Court Bookings screen
import { redirect } from 'next/navigation';
import pool, { query, field, cleanError } from '../../lib/db';

// CREATE: book a court for an existing customer, or for a new walk-in guest.
// For a new guest, adding the customer and booking the court run inside one
// TRANSACTION: if the booking fails (e.g. the slot is taken), the new
// customer is rolled back too, so nothing is half-saved (ACID, Lecture 8A).
export async function bookCourt(formData) {
  const guestFirst = field(formData, 'guest_first_name');
  const guestLast = field(formData, 'guest_last_name');
  const guestPhone = field(formData, 'guest_phone');
  const bookingValues = [
    field(formData, 'court_number'),
    field(formData, 'booking_date'),
    field(formData, 'start_time'),
    field(formData, 'end_time'),
  ];

  let error = null;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    let customerId = field(formData, 'customer_id');
    if (!customerId) {
      if (!guestFirst || !guestLast || !guestPhone) {
        throw new Error('Choose a customer, or enter the guest\'s first name, last name and phone.');
      }
      const result = await client.query(
        `INSERT INTO customer (first_name, last_name, phone)
         VALUES ($1, $2, $3)
         RETURNING customer_id`,
        [guestFirst, guestLast, guestPhone]
      );
      customerId = result.rows[0].customer_id;
    }

    await client.query('CALL book_court($1, $2, $3, $4, $5)', [customerId, ...bookingValues]);
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK');
    error = cleanError(e);
  } finally {
    client.release();
  }
  redirect(error ? `/bookings?error=${encodeURIComponent(error)}` : '/bookings?ok=Court booked.');
}

// UPDATE: cancel a booking (frees the slot for someone else)
export async function cancelBooking(formData) {
  let error = null;
  try {
    await query(`UPDATE court_booking SET status = 'Cancelled' WHERE booking_id = $1`,
      [field(formData, 'booking_id')]);
  } catch (e) {
    error = cleanError(e);
  }
  redirect(error ? `/bookings?error=${encodeURIComponent(error)}` : '/bookings?ok=Booking cancelled.');
}

// DELETE: remove a booking (blocked by the foreign key if it has a payment)
export async function deleteBooking(formData) {
  let error = null;
  try {
    await query('DELETE FROM court_booking WHERE booking_id = $1', [field(formData, 'booking_id')]);
  } catch (e) {
    error = cleanError(e);
  }
  redirect(error ? `/bookings?error=${encodeURIComponent(error)}` : '/bookings?ok=Booking deleted.');
}
