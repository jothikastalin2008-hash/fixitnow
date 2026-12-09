import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Button from '../../components/Button.jsx';
import FormField from '../../components/FormField.jsx';
import SubmissionStatus from '../../components/SubmissionStatus.jsx';
import { useSession } from '../../hooks/useSession.js';
import { useSubmission } from '../../hooks/useSubmission.js';
import { accountApi } from '../../services/identity.js';

const labels = {
  verify: 'Verify email',
  reset: 'Reset password',
  change: 'Confirm email change',
};
const messages = {
  verify: 'Email verified. You can now sign in.',
  reset: 'Password reset. Sign in with your new password.',
  change: 'Email updated. Sign in with your new address.',
};

export default function TokenAction({ action }) {
  const { hash } = useLocation();
  const [token] = useState(() =>
    new URLSearchParams(hash.slice(1)).get('token'),
  );
  const session = useSession();
  const form = useSubmission();

  useEffect(() => {
    if (hash)
      window.history.replaceState(
        window.history.state,
        '',
        window.location.pathname,
      );
  }, [hash]);

  function send(event) {
    event.preventDefault();
    const element = event.currentTarget;
    const password = new FormData(element).get('password');
    form.submit(async () => {
      try {
        if (action === 'verify') await accountApi.verify(token);
        if (action === 'reset') await accountApi.reset({ token, password });
        if (action === 'change') await accountApi.confirmEmail(token);
        if (action !== 'verify') session.clear();
        return messages[action];
      } finally {
        if (element.elements.password) element.elements.password.value = '';
      }
    });
  }

  const signedOut = action === 'change' && session.status !== 'ready';
  return (
    <section className="stack">
      <h1>{labels[action]}</h1>
      {!form.message &&
        (!token ? (
          <p role="alert">
            Open the link from your FixItNow email to continue.
          </p>
        ) : signedOut ? (
          <p role="status">
            Sign in with your current email address, then reopen this link.
          </p>
        ) : (
          <form className="stack" onSubmit={send} aria-busy={form.pending}>
            {action === 'reset' && (
              <FormField
                name="password"
                label="New password"
                type="password"
                autoComplete="new-password"
                minLength={12}
                maxLength={72}
                required
                error={form.error?.fields.password}
                hint="Use at least 12 characters and at most 72 UTF-8 bytes."
              />
            )}
            <Button type="submit" disabled={form.pending}>
              {labels[action]}
            </Button>
          </form>
        ))}
      <SubmissionStatus
        error={
          form.error?.fields?.token
            ? { ...form.error, message: form.error.fields.token }
            : form.error
        }
        message={form.message}
        pending={form.pending}
      />
      <Link className="identity-link" to="/login">
        Sign in
      </Link>
    </section>
  );
}
