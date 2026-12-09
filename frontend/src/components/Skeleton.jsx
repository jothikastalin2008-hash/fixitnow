export default function Skeleton({ label = 'Loading' }) {
  return (
    <div role="status" className="skeleton">
      <span className="sr-only">{label}</span>
      <span aria-hidden="true" />
      <span aria-hidden="true" />
    </div>
  );
}
