import { login } from "../actions";

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main>
      <form className="login" action={login}>
        <h1>Job Monitor</h1>
        <label htmlFor="password" className="small">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required autoFocus />
        {error && <p className="error">That password didn&apos;t match.</p>}
        <button className="btn primary" type="submit">Sign in</button>
      </form>
    </main>
  );
}
