export function log(event) {
  const output = event.level === 'error' ? console.error : console.log;
  output(JSON.stringify(event));
}

// PostgreSQL SQLSTATE values have a fixed format. Provider messages can contain secrets.
export function safeDatabaseCode(error) {
  return typeof error?.code === 'string' && /^[0-9A-Z]{5}$/.test(error.code)
    ? error.code
    : undefined;
}
