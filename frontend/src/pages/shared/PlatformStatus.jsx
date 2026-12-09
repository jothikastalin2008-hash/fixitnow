import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import Button from '../../components/Button.jsx';
import Card from '../../components/Card.jsx';
import Skeleton from '../../components/Skeleton.jsx';
import StatusChip from '../../components/StatusChip.jsx';
import { getHealth } from '../../services/health.js';
import { mapApiError } from '../../services/api.js';

export default function PlatformStatus() {
  const [request, setRequest] = useState({ result: 'loading', attempt: 0 });
  const { attempt } = request;

  useEffect(() => {
    const controller = new AbortController();
    getHealth(controller.signal).then(
      () => {
        if (!controller.signal.aborted)
          setRequest({ result: 'ready', attempt });
      },
      (error) => {
        if (!controller.signal.aborted)
          setRequest({ result: 'failed', attempt, error: mapApiError(error) });
      },
    );
    return () => controller.abort();
  }, [attempt]);

  return (
    <section className="stack status-page" aria-labelledby="status-title">
      <header>
        <h1 id="status-title">Platform status</h1>
        <p className="muted">Check whether the FixItNow API is responding.</p>
      </header>
      <Card className="stack">
        <h2>FixItNow API</h2>
        {request.result === 'loading' && (
          <Skeleton label="Checking API status" />
        )}
        {request.result === 'ready' && (
          <p role="status">
            <StatusChip tone="success">Operational</StatusChip>
          </p>
        )}
        {request.result === 'failed' && (
          <div role="alert" className="status-error">
            <StatusChip tone="error">Unavailable</StatusChip>
            <p>{request.error.message}</p>
            {request.error.correlationId && (
              <p>Reference {request.error.correlationId}</p>
            )}
          </div>
        )}
        <Button
          className="self-start"
          disabled={request.result === 'loading'}
          variant="secondary"
          onClick={() =>
            setRequest({ result: 'loading', attempt: attempt + 1 })
          }
        >
          <RefreshCw size={17} aria-hidden="true" /> Check again
        </Button>
      </Card>
    </section>
  );
}
