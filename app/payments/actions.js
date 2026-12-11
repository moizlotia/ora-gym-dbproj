'use server';
// Form actions for the Payments screen
import { redirect } from 'next/navigation';
import { query, field, cleanError } from '../../lib/db';

// CREATE: record a payment for a membership OR a court booking.
// The "for" drop-down sends values like "m:12" (membership 12) or "b:4" (booking 4).
export async function recordPayment(formData) {
  const target = field(formData, 'for') || '';
  const [kind, id] = target.split(':');
  const membershipId = kind === 'm' ? id : null;
  const bookingId = kind === 'b' ? id : null;

  let error = null;
  try {
    await query(
      'CALL record_payment($1, $2, $3, $4, $5, $6, COALESCE($7::DATE, CURRENT_DATE))',
      [
        membershipId,
        bookingId,
        field(formData, 'amount'),
        field(formData, 'payment_method'),
        field(formData, 'status'),
        field(formData, 'received_by'),
        field(formData, 'due_date'),
      ]
    );
  } catch (e) {
    error = cleanError(e);
  }
  redirect(error ? `/payments?error=${encodeURIComponent(error)}` : '/payments?ok=Payment recorded.');
}

// UPDATE: change a payment's status (e.g. Pending -> Cleared, or Rejected)
// Trigger trg_set_payment_date fills in the payment date when it clears.
export async function updatePaymentStatus(formData) {
  let error = null;
  try {
    await query('UPDATE payment SET status = $1 WHERE payment_id = $2',
      [field(formData, 'status'), field(formData, 'payment_id')]);
  } catch (e) {
    error = cleanError(e);
  }
  redirect(error ? `/payments?error=${encodeURIComponent(error)}` : '/payments?ok=Payment status updated.');
}
