import { useState } from 'react';
import { Search } from 'lucide-react';
import Button from '../../components/Button.jsx';
import Card from '../../components/Card.jsx';
import FormField from '../../components/FormField.jsx';
import SortableTable from '../../components/SortableTable.jsx';
import StatusChip from '../../components/StatusChip.jsx';

const columns = [
  { key: 'name', label: 'Area', sortable: true, rowHeader: true },
  { key: 'detail', label: 'Purpose' },
  {
    key: 'availability',
    label: 'Availability',
    render: () => <StatusChip>Planned</StatusChip>,
  },
];

export default function WorkspaceGuide({ workspace }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('');
  const rows = workspace.areas.filter(({ name, detail }) =>
    `${name} ${detail}`.toLowerCase().includes(filter),
  );
  return (
    <section className="stack" aria-labelledby="guide-title">
      <header>
        <h1 id="guide-title">{workspace.name} workspace guide</h1>
        <p className="muted">Find the activities planned for this workspace.</p>
      </header>
      <Card>
        <form
          role="search"
          className="filter-form"
          onSubmit={(event) => {
            event.preventDefault();
            setFilter(query.trim().toLowerCase());
          }}
        >
          <FormField
            label="Search workspace areas"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <Button type="submit">
            <Search size={17} aria-hidden="true" /> Search
          </Button>
          {filter && (
            <Button
              variant="secondary"
              onClick={() => {
                setQuery('');
                setFilter('');
              }}
            >
              Clear search
            </Button>
          )}
        </form>
        <p role="status" className="result-count">
          {rows.length} {rows.length === 1 ? 'area' : 'areas'} found
        </p>
        <SortableTable
          caption={`${workspace.name} workspace areas`}
          columns={columns}
          rows={rows}
        />
      </Card>
    </section>
  );
}
