'use server';
// Form actions for the Customers screens (Create, Update, Delete)
import { redirect } from 'next/navigation';
import { query, field, cleanError } from '../../lib/db';

function customerValues(formData) {
  return [
    field(formData, 'first_name'),
    field(formData, 'last_name'),
    field(formData, 'phone'),
    field(formData, 'email'),
    field(formData, 'address'),
    field(formData, 'date_of_birth'),
    field(formData, 'gender'),
  ];
}

// CREATE: add a new customer (member or padel guest)
export async function addCustomer(formData) {
  let error = null;
  try {
    await query(
      `INSERT INTO customer (first_name, last_name, phone, email, address, date_of_birth, gender)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      customerValues(formData)
    );
  } catch (e) {
    error = cleanError(e);
  }
  redirect(error ? `/customers?error=${encodeURIComponent(error)}` : '/customers?ok=Customer added.');
}

// UPDATE: edit a customer's details
export async function updateCustomer(formData) {
  const id = field(formData, 'customer_id');
  let error = null;
  try {
    await query(
      `UPDATE customer
       SET first_name = $1, last_name = $2, phone = $3, email = $4,
           address = $5, date_of_birth = $6, gender = $7
       WHERE customer_id = $8`,
      [...customerValues(formData), id]
    );
  } catch (e) {
    error = cleanError(e);
  }
  redirect(error ? `/customers/${id}?error=${encodeURIComponent(error)}` : `/customers/${id}?ok=Details saved.`);
}

// DELETE: remove a customer (blocked by the foreign keys if they have history)
export async function deleteCustomer(formData) {
  let error = null;
  try {
    await query('DELETE FROM customer WHERE customer_id = $1', [field(formData, 'customer_id')]);
  } catch (e) {
    error = cleanError(e);
  }
  redirect(error ? `/customers?error=${encodeURIComponent(error)}` : '/customers?ok=Customer deleted.');
}
