import { useEffect, useState } from 'react';
import Button from '../../components/Button.jsx';
import Card from '../../components/Card.jsx';
import Dialog from '../../components/Dialog.jsx';
import FormField from '../../components/FormField.jsx';
import Skeleton from '../../components/Skeleton.jsx';
import SortableTable from '../../components/SortableTable.jsx';
import StatusChip from '../../components/StatusChip.jsx';
import SubmissionStatus from '../../components/SubmissionStatus.jsx';
import { useSession } from '../../hooks/useSession.js';
import { useSubmission } from '../../hooks/useSubmission.js';
import { mapApiError } from '../../services/api.js';
import { accountApi } from '../../services/identity.js';

export default function Users() {
  const session = useSession();
  const [filters, setFilters] = useState({ page: 1 });
  const [result, setResult] = useState({});
  const [target, setTarget] = useState(null);
  const [revision, setRevision] = useState(0);
  const form = useSubmission();

  useEffect(() => {
    const controller = new AbortController();
    accountApi.users(filters, controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setResult({ filters, revision, data });
      },
      (error) => {
        if (!controller.signal.aborted)
          setResult({ filters, revision, error: mapApiError(error) });
      },
    );
    return () => controller.abort();
  }, [filters, revision]);

  const current =
    result.filters === filters && result.revision === revision ? result : {};
  const columns = [
    { key: 'name', label: 'Name', rowHeader: true, sortable: true },
    { key: 'email', label: 'Email' },
    { key: 'role', label: 'Role', sortable: true },
    {
      key: 'active',
      label: 'Status',
      render: (account) => (
        <StatusChip tone={account.active ? 'success' : 'neutral'}>
          {account.active
            ? account.verified
              ? 'Active'
              : 'Pending verification'
            : 'Inactive'}
        </StatusChip>
      ),
    },
    {
      key: 'actions',
      label: 'Action',
      render: (account) => {
        if (account.id === session.account.id) return 'Your account';
        if (account.role === 'Staff' && account.active)
          return 'Staff deactivation unavailable';
        return (
          <Button
            variant="secondary"
            onClick={() => setTarget(account)}
            disabled={form.pending}
            aria-label={`${account.active ? 'Deactivate' : 'Activate'} ${account.name}`}
          >
            {account.active ? 'Deactivate' : 'Activate'}
          </Button>
        );
      },
    },
  ];

  return (
    <section className="stack">
      <header>
        <h1>Users</h1>
        <p className="muted">Review roles and manage account activation.</p>
      </header>
      <Card className="stack">
        <form
          className="filter-form"
          onSubmit={(event) => {
            event.preventDefault();
            const { role, active } = Object.fromEntries(
              new FormData(event.currentTarget),
            );
            setFilters({
              page: 1,
              role: role || undefined,
              active: active || undefined,
            });
          }}
        >
          <FormField label="Role" name="role" as="select">
            <option value="">All roles</option>
            <option>Resident</option>
            <option>Staff</option>
            <option>Admin</option>
          </FormField>
          <FormField label="Activation" name="active" as="select">
            <option value="">All accounts</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </FormField>
          <Button type="submit">Apply filters</Button>
        </form>
        {current.error ? (
          <>
            <p role="alert">{current.error.message}</p>
            <Button
              className="self-start"
              onClick={() => setRevision(revision + 1)}
            >
              Try again
            </Button>
          </>
        ) : current.data ? (
          <>
            <p role="status">{current.data.meta.total} accounts found</p>
            <SortableTable
              caption="User accounts"
              columns={columns}
              rows={current.data.data}
              emptyMessage="No accounts match these filters."
            />
            <div className="pagination">
              <Button
                variant="secondary"
                disabled={filters.page <= 1}
                onClick={() =>
                  setFilters({ ...filters, page: filters.page - 1 })
                }
              >
                Previous
              </Button>
              <span>Page {filters.page}</span>
              <Button
                variant="secondary"
                disabled={
                  filters.page * current.data.meta.limit >=
                  current.data.meta.total
                }
                onClick={() =>
                  setFilters({ ...filters, page: filters.page + 1 })
                }
              >
                Next
              </Button>
            </div>
          </>
        ) : (
          <Skeleton label="Loading users" />
        )}
        {!target && <SubmissionStatus message={form.message} />}
      </Card>
      <Dialog
        open={Boolean(target)}
        onClose={() => {
          if (!form.pending) setTarget(null);
        }}
        title={target?.active ? 'Deactivate account' : 'Activate account'}
      >
        {target && (
          <div className="stack">
            <p>
              {target.active ? 'Deactivate' : 'Activate'} the account for{' '}
              {target.name}?
            </p>
            <Button
              onClick={() =>
                form.submit(async () => {
                  await accountApi.activate(target.id, !target.active);
                  setTarget(null);
                  setRevision((value) => value + 1);
                  return target.active
                    ? 'Account deactivated.'
                    : 'Account activated.';
                })
              }
              disabled={form.pending}
              className="self-start"
            >
              Confirm
            </Button>
            <SubmissionStatus pending={form.pending} error={form.error} />
          </div>
        )}
      </Dialog>
    </section>
  );
}
