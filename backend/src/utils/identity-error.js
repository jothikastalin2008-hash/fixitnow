export class IdentityError extends Error {
  constructor(status, { code, message, fields, retryAfter } = {}) {
    super(message || 'Identity operation denied');
    this.status = status;
    this.publicDetails = { code, message, fields, retryAfter };
  }
}
