import Button from '../../components/Button.jsx';

export default function NotFound() {
  return (
    <section className="stack status-page">
      <h1>Page unavailable</h1>
      <p>Check the address or return to the FixItNow home page.</p>
      <Button className="self-start" to="/">
        FixItNow home
      </Button>
    </section>
  );
}
