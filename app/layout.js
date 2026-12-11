import Link from 'next/link';
import './globals.css';
import { getUser } from '../lib/auth';
import { logout } from './login/actions';

export const metadata = {
  title: 'ORA Gym & Padel',
  description: 'Gym Membership Management System - CS 341 project',
};

const links = [
  { href: '/', label: 'Dashboard' },
  { href: '/customers', label: 'Customers' },
  { href: '/memberships', label: 'Memberships' },
  { href: '/bookings', label: 'Court Bookings' },
  { href: '/payments', label: 'Payments', managerOnly: true },
];

export default async function RootLayout({ children }) {
  const user = await getUser();

  // not logged in: only the login page is shown, without the sidebar
  if (!user) {
    return (
      <html lang="en">
        <body className="login-page">{children}</body>
      </html>
    );
  }

  return (
    <html lang="en">
      <body>
        <aside className="sidebar">
          <div className="brand">
            ORA <span>Gym &amp; Padel</span>
          </div>
          <nav>
            {links
              .filter((link) => !link.managerOnly || user.role === 'Manager')
              .map((link) => (
                <Link key={link.href} href={link.href}>
                  {link.label}
                </Link>
              ))}
          </nav>
          <div className="sidebar-user">
            <div>{user.name}</div>
            <small>{user.role}</small>
            <form action={logout}>
              <button type="submit" className="secondary">Log out</button>
            </form>
          </div>
        </aside>
        <main className="content">{children}</main>
      </body>
    </html>
  );
}
