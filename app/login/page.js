// LOGIN: the manager and receptionists sign in before using the system
import Flash from '../../components/Flash';
import { login } from './actions';

export const dynamic = 'force-dynamic';

export default async function LoginPage({ searchParams }) {
  const params = await searchParams;

  return (
    <div className="login-box">
      <div className="login-brand">ORA <span>Gym &amp; Padel</span></div>
      <div className="card">
        <h2>Staff login</h2>
        <Flash params={params} />
        <form action={login} className="login-form">
          <label>Username<input name="username" required autoComplete="username" /></label>
          <label>Password<input name="password" type="password" required autoComplete="current-password" /></label>
          <button type="submit">Log in</button>
        </form>
      </div>
    </div>
  );
}
