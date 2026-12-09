import Button from '../../components/Button.jsx';
import Card from '../../components/Card.jsx';
import Skeleton from '../../components/Skeleton.jsx';
import SubmissionStatus from '../../components/SubmissionStatus.jsx';
import { useProfile } from '../../hooks/useProfile.js';
import { useSubmission } from '../../hooks/useSubmission.js';
import { accountApi } from '../../services/identity.js';

export default function Settings() {
  const { profile, error, retry, update } = useProfile();
  const form = useSubmission();
  return (
    <section className="stack identity-page">
      <h1>Settings</h1>
      {error ? (
        <>
          <p role="alert">{error.message}</p>
          <Button className="self-start" onClick={retry}>
            Try again
          </Button>
        </>
      ) : profile ? (
        <Card className="stack">
          <h2>Email notifications</h2>
          <form
            className="stack"
            aria-busy={form.pending}
            onSubmit={(event) => {
              event.preventDefault();
              const emailAlerts = new FormData(event.currentTarget).has(
                'emailAlerts',
              );
              form.submit(async () => {
                update(await accountApi.updateProfile({ emailAlerts }));
                return 'Your notification preference was saved.';
              });
            }}
          >
            <label className="preference">
              <input
                type="checkbox"
                name="emailAlerts"
                defaultChecked={profile.emailAlerts}
              />{' '}
              Receive maintenance email alerts
            </label>
            <p className="muted">
              Verification and password recovery emails are sent when requested.
            </p>
            <Button
              type="submit"
              className="self-start"
              disabled={form.pending}
            >
              Save settings
            </Button>
            <SubmissionStatus {...form} />
          </form>
        </Card>
      ) : (
        <Skeleton label="Loading settings" />
      )}
    </section>
  );
}
