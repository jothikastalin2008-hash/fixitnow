import { Link, Navigate, useNavigate } from 'react-router-dom';
import Button from '../../components/Button.jsx';
import FormField from '../../components/FormField.jsx';
import SubmissionStatus from '../../components/SubmissionStatus.jsx';
import { roleHome } from '../../context/session.js';
import { useSession } from '../../hooks/useSession.js';
import { useSubmission } from '../../hooks/useSubmission.js';
import { accountApi } from '../../services/identity.js';

export default function AccountForm({ registration = false }) {
  const session = useSession();
  const navigate = useNavigate();
  const form = useSubmission();
  if (session.status === 'ready')
    return <Navigate to={roleHome(session.account)} replace />;
  const heading = registration ? 'Create a resident account' : 'Sign in';
  const waiting = session.status === 'loading';
  const fields = form.error?.fields || {};

  function send(event) {
    event.preventDefault();
    const element = event.currentTarget;
    const input = Object.fromEntries(new FormData(element));
    form.submit(async () => {
      try {
        if (registration) {
          await accountApi.register(input);
          return 'Account created. Check your email for a verification link.';
        }
        const account = await session.signIn(input);
        navigate(roleHome(account), { replace: true });
      } finally {
        element.elements.password.value = '';
      }
    });
  }

  return (
    <section className="stack">
      <header>
        <h1>{heading}</h1>
        <p className="muted">
          {registration
            ? 'Verify your email to access the resident workspace.'
            : 'Use your verified email address to open your workspace.'}
        </p>
      </header>
      {session.status === 'expired' && (
        <p role="alert" className="field-error">
          Your session ended. Sign in again.
        </p>
      )}
      {waiting && <p role="status">Checking for an existing session…</p>}
      <form
        className="stack"
        onSubmit={send}
        aria-busy={form.pending || waiting}
      >
        {registration && (
          <FormField
            name="name"
            label="Full name"
            autoComplete="name"
            required
            maxLength={100}
            error={fields.name}
          />
        )}
        <FormField
          name="email"
          label="Email address"
          type="email"
          autoComplete="email"
          required
          maxLength={254}
          error={fields.email}
        />
        <FormField
          name="password"
          label="Password"
          type="password"
          autoComplete={registration ? 'new-password' : 'current-password'}
          required
          minLength={registration ? 12 : undefined}
          maxLength={72}
          hint={
            registration
              ? 'Use at least 12 characters and at most 72 UTF-8 bytes.'
              : undefined
          }
          error={fields.password}
        />
        <Button type="submit" disabled={form.pending || waiting}>
          {heading}
        </Button>
        <SubmissionStatus {...form} />
      </form>
      <div className="auth-links">
        {registration ? (
          <Link to="/login">Already registered? Sign in</Link>
        ) : (
          <>
            <Link to="/register">Create a resident account</Link>
            <Link to="/forgot-password">Forgot your password?</Link>
          </>
        )}
        <Link to="/resend-verification">Resend verification email</Link>
      </div>
    </section>
  );
}
