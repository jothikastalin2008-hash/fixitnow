import { useId, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';

const collator = new Intl.Collator(undefined, { numeric: true });

export default function SortableTable({
  caption,
  columns,
  rows,
  emptyMessage = 'No results.',
}) {
  const [sort, setSort] = useState(null);
  const captionId = useId();
  const selected = columns.find((column) => column.key === sort?.key);
  const sorted = selected
    ? [...rows].sort((left, right) => {
        const compare =
          selected.compare ||
          ((a, b) => collator.compare(a[selected.key], b[selected.key]));
        return compare(left, right) * (sort.direction === 'ascending' ? 1 : -1);
      })
    : rows;

  return (
    <div
      className="table-scroll"
      role="region"
      aria-labelledby={captionId}
      tabIndex={0}
    >
      <table>
        <caption id={captionId}>{caption}</caption>
        <thead>
          <tr>
            {columns.map(({ key, label, sortable }) => {
              const direction = sort?.key === key ? sort.direction : undefined;
              const Icon =
                direction === 'ascending'
                  ? ArrowUp
                  : direction === 'descending'
                    ? ArrowDown
                    : ArrowUpDown;
              return (
                <th key={key} scope="col" aria-sort={direction}>
                  {sortable ? (
                    <button
                      type="button"
                      onClick={() =>
                        setSort({
                          key,
                          direction:
                            direction === 'ascending'
                              ? 'descending'
                              : 'ascending',
                        })
                      }
                    >
                      {label}
                      <Icon size={15} aria-hidden="true" />
                    </button>
                  ) : (
                    label
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sorted.map((row) => (
            <tr key={row.id}>
              {columns.map(({ key, render, rowHeader }) => {
                const Cell = rowHeader ? 'th' : 'td';
                return (
                  <Cell scope={rowHeader ? 'row' : undefined} key={key}>
                    {render ? render(row) : row[key]}
                  </Cell>
                );
              })}
            </tr>
          ))}
          {!sorted.length && (
            <tr>
              <td colSpan={columns.length}>{emptyMessage}</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
