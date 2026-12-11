// The logged-in staff member, for use inside pages
import { cookies } from 'next/headers';
import { COOKIE, readSession } from './session';

export async function getUser() {
  const store = await cookies();
  return readSession(store.get(COOKIE)?.value);
}
