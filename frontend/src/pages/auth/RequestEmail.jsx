import { Link } from 'react-router-dom';
import Button from '../../components/Button.jsx';
import FormField from '../../components/FormField.jsx';
import SubmissionStatus from '../../components/SubmissionStatus.jsx';
import { useSubmission } from '../../hooks/useSubmission.js';
import { accountApi } from '../../services/identity.js';

export default function RequestEmail({ resend = false }) {
  const form = useSubmission();
  function send(event) {
    event.preventDefault();
    const { email } = Object.fromEntries(new FormData(event.currentTarget));
    form.submit(
      async () =>
        (await (resend ? accountApi.resend(email) : accountApi.forgot(email)))
          .message,
    );
  }
  return (
    <section className="stack">
      <header>
        <h1>{resend ? 'Resend verification email' : 'Forgot password'}</h1>
        <p className="muted">Enter the email address you used for FixItNow.</p>
      </header>
      <form className="stack" onSubmit={send} aria-busy={form.pending}>
        <FormField
          name="email"
          label="Email address"
          autoComplete="email"
          type="email"
          maxLength={254}
          required
          error={form.error?.fields.email}
        />
        <Button type="submit" disabled={form.pending}>
          Send email
        </Button>
        <SubmissionStatus {...form} />
      </form>
      <Link className="identity-link" to="/login">
        Back to sign in
      </Link>
    </section>
  );
}
