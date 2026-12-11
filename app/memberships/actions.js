'use server';
// Form actions for the Memberships screen.
// Business actions call our stored procedures; the triggers check the rules.
import { redirect } from 'next/navigation';
import { query, field, cleanError } from '../../lib/db';

async function run(sql, params, okMessage) {
  let error = null;
  try {
    await query(sql, params);
  } catch (e) {
    error = cleanError(e);
  }
  redirect(error ? `/memberships?error=${encodeURIComponent(error)}` : `/memberships?ok=${encodeURIComponent(okMessage)}`);
}

// CREATE: new membership (procedure works out the end date)
export async function createMembership(formData) {
  await run(
    'CALL create_membership($1, $2, $3, $4, $5, COALESCE($6::DATE, CURRENT_DATE))',
    [
      field(formData, 'customer_id'),
      field(formData, 'plan_id'),
      field(formData, 'package_id'),
      field(formData, 'trainer_id'),
      field(formData, 'locker_id'),
      field(formData, 'start_date'),
    ],
    'Membership created.'
  );
}

// UPDATE: freeze from today
export async function freezeMembership(formData) {
  await run('CALL freeze_membership($1, CURRENT_DATE)', [field(formData, 'membership_id')], 'Membership frozen.');
}

// UPDATE: unfreeze today (end date is pushed forward by the days frozen)
export async function unfreezeMembership(formData) {
  await run('CALL unfreeze_membership($1, CURRENT_DATE)', [field(formData, 'membership_id')],
    'Membership unfrozen and end date extended.');
}

// DELETE: remove a membership (blocked by the foreign key if it has payments)
export async function deleteMembership(formData) {
  await run('DELETE FROM membership WHERE membership_id = $1', [field(formData, 'membership_id')],
    'Membership deleted.');
}
