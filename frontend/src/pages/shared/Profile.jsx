import { useEffect, useState } from 'react';
import { CircleUserRound } from 'lucide-react';
import Button from '../../components/Button.jsx';
import Card from '../../components/Card.jsx';
import FormField from '../../components/FormField.jsx';
import Skeleton from '../../components/Skeleton.jsx';
import SubmissionStatus from '../../components/SubmissionStatus.jsx';
import { useProfile } from '../../hooks/useProfile.js';
import { useSession } from '../../hooks/useSession.js';
import { useSubmission } from '../../hooks/useSubmission.js';
import { accountApi } from '../../services/identity.js';

function AvatarEditor({ hasAvatar }) {
  const [avatar, setAvatar] = useState(null);
  const [preview, setPreview] = useState(null);
  const [revision, setRevision] = useState(0);
  const [present, setPresent] = useState(hasAvatar);
  const form = useSubmission();

  useEffect(() => {
    if (!present) return;
    const controller = new AbortController();
    let url;
    accountApi
      .avatar(controller.signal)
      .then((blob) => {
        if (!controller.signal.aborted) {
          url = URL.createObjectURL(blob);
          setAvatar(url);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setAvatar(null);
      });
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [present, revision]);

  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );

  return (
    <Card className="stack">
      <h2>Profile photo</h2>
      {preview || avatar ? (
        <img
          className="avatar-preview"
          src={preview || avatar}
          alt={
            preview ? 'Selected profile photo preview' : 'Current profile photo'
          }
          width="96"
          height="96"
        />
      ) : (
        <CircleUserRound
          className="avatar-placeholder"
          size={64}
          aria-hidden="true"
        />
      )}
      <form
        className="stack"
        aria-busy={form.pending}
        onSubmit={(event) => {
          event.preventDefault();
          const element = event.currentTarget;
          const file = new FormData(element).get('file');
          form.submit(async () => {
            await accountApi.uploadAvatar(file);
            element.reset();
            setPreview(null);
            setPresent(true);
            setRevision((value) => value + 1);
            return 'Profile photo updated.';
          });
        }}
      >
        <FormField
          name="file"
          label="Choose profile photo"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          hint="JPEG, PNG, or WebP. Maximum 5 MiB."
          error={form.error?.fields.file}
          disabled={form.pending}
          required
          onChange={(event) => {
            const file = event.target.files[0];
            setPreview(
              file &&
                ['image/jpeg', 'image/png', 'image/webp'].includes(file.type) &&
                file.size <= 5 * 1024 * 1024
                ? URL.createObjectURL(file)
                : null,
            );
          }}
        />
        <Button type="submit" className="self-start" disabled={form.pending}>
          Upload photo
        </Button>
        <SubmissionStatus {...form} />
      </form>
    </Card>
  );
}

function Details({ profile, onChange }) {
  const form = useSubmission();
  return (
    <Card className="stack">
      <h2>Personal details</h2>
      <form
        className="stack"
        aria-busy={form.pending}
        onSubmit={(event) => {
          event.preventDefault();
          const { name, phone } = Object.fromEntries(
            new FormData(event.currentTarget),
          );
          form.submit(async () => {
            onChange(await accountApi.updateProfile({ name, phone }));
            return 'Profile saved.';
          });
        }}
      >
        <FormField
          label="Full name"
          name="name"
          defaultValue={profile.name}
          maxLength={100}
          required
          error={form.error?.fields.name}
        />
        <FormField
          label="Phone"
          name="phone"
          type="tel"
          autoComplete="tel"
          defaultValue={profile.phone || ''}
          maxLength={25}
          error={form.error?.fields.phone}
        />
        <Button type="submit" className="self-start" disabled={form.pending}>
          Save profile
        </Button>
        <SubmissionStatus {...form} />
      </form>
    </Card>
  );
}

function EmailChange({ profile, onChange }) {
  const form = useSubmission();
  return (
    <Card className="stack">
      <h2>Email address</h2>
      <p>
        Registered email <strong>{profile.email}</strong>
      </p>
      {profile.pendingEmail && (
        <p className="preview-note" role="status">
          Pending verification for {profile.pendingEmail.email}. Sign in with
          your registered email until confirmed.
        </p>
      )}
      <form
        className="stack"
        aria-busy={form.pending}
        onSubmit={(event) => {
          event.preventDefault();
          const element = event.currentTarget;
          const email = new FormData(element).get('email');
          form.submit(async () => {
            const requested = await accountApi.requestEmail(email);
            onChange({
              ...profile,
              pendingEmail: { email: requested.pendingEmail },
            });
            element.reset();
            return 'Check the new address for a confirmation link.';
          });
        }}
      >
        <FormField
          label="New email address"
          name="email"
          type="email"
          maxLength={254}
          required
          error={form.error?.fields.email}
        />
        <Button type="submit" className="self-start" disabled={form.pending}>
          Send confirmation
        </Button>
        <SubmissionStatus {...form} />
      </form>
    </Card>
  );
}

export default function Profile() {
  const { profile, error, retry, update } = useProfile();
  const session = useSession();

  function refreshProfile(result) {
    update(result);
    session.updateAccount(result);
  }

  return (
    <section className="stack identity-page">
      <h1>My profile</h1>
      {error ? (
        <>
          <p role="alert">{error.message}</p>
          <Button className="self-start" onClick={retry}>
            Try again
          </Button>
        </>
      ) : profile ? (
        <>
          <Details profile={profile} onChange={refreshProfile} />
          <EmailChange profile={profile} onChange={update} />
          <AvatarEditor hasAvatar={profile.hasAvatar} />
        </>
      ) : (
        <Skeleton label="Loading profile" />
      )}
    </section>
  );
}
