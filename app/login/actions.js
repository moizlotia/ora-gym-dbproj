'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { scryptSync, timingSafeEqual } from 'node:crypto';
import { query, field } from '../../lib/db';
import { COOKIE, createSession } from '../../lib/session';

// Compare a typed password with the stored hash ('scrypt$salt$hash')
function checkPassword(password, stored) {
  const [method, salt, hash] = String(stored || '').split('$');
  if (method !== 'scrypt' || !salt || !hash) return false;
  const typed = scryptSync(password, salt, 64);
  const saved = Buffer.from(hash, 'hex');
  return saved.length === typed.length && timingSafeEqual(saved, typed);
}

export async function login(formData) {
  const username = field(formData, 'username');
  const password = String(formData.get('password') || '');

  // READ: find the staff member by username (parameterized, so no SQL injection)
  const rows = await query(
    `SELECT staff_id, first_name || ' ' || last_name AS name, username, role, password_hash
     FROM staff
     WHERE LOWER(username) = LOWER($1) AND role IN ('Manager', 'Receptionist')`,
    [username]
  );
  const staff = rows[0];

  if (!staff || !checkPassword(password, staff.password_hash)) {
    redirect('/login?error=' + encodeURIComponent('Wrong username or password.'));
  }

  // the manager is shown by name; front desk logins are shown by screen (e.g. screen1)
  const shownName = staff.role === 'Manager' ? staff.name : staff.username;
  const token = await createSession({ id: staff.staff_id, name: shownName, role: staff.role });
  const store = await cookies();
  store.set(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 12 * 3600,
  });
  redirect('/');
}

export async function logout() {
  const store = await cookies();
  store.delete(COOKIE);
  redirect('/login');
}
