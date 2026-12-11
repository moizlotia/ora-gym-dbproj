// Runs before every page: staff must be logged in, and only the manager
// can open Payments (so receptionists cannot see the gym's revenue)
import { NextResponse } from 'next/server';
import { COOKIE, readSession } from './lib/session';

export async function middleware(request) {
  const { pathname } = request.nextUrl;
  const user = await readSession(request.cookies.get(COOKIE)?.value);

  if (pathname === '/login') {
    return user ? NextResponse.redirect(new URL('/', request.url)) : NextResponse.next();
  }

  if (!user) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  if (pathname.startsWith('/payments') && user.role !== 'Manager') {
    const url = new URL('/', request.url);
    url.searchParams.set('error', 'Only the manager can open Payments.');
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
