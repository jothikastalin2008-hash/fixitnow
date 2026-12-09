export default function SubmissionStatus({ error, message, pending }) {
  const text = error?.fields?.request || error?.message;
  return (
    <>
      {text && (
        <p className="field-error" role="alert">
          {text}
        </p>
      )}
      <p className={message ? 'identity-success' : 'sr-only'} role="status">
        {pending ? 'Please wait…' : message}
      </p>
    </>
  );
}
