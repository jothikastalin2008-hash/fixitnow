import {
  body,
  checkExact,
  matchedData,
  param,
  query,
  validationResult,
} from 'express-validator';
import { IdentityError } from '../utils/identity-error.js';
import {
  acceptablePassword,
  normalizeEmail,
  roles,
  validEmail,
  validId,
  validName,
  validToken,
} from '../utils/identity-values.js';

const email = () =>
  body('email')
    .customSanitizer((value) =>
      typeof value === 'string' ? normalizeEmail(value) : value,
    )
    .custom(validEmail)
    .withMessage('Enter a valid email address.');
const name = () =>
  body('name')
    .custom(validName)
    .withMessage('Enter a name up to 100 characters.')
    .bail()
    .customSanitizer((value) => value.trim());
const password = () =>
  body('password')
    .custom(acceptablePassword)
    .withMessage('Use at least 12 characters and at most 72 UTF-8 bytes.');
const token = () =>
  body('token')
    .custom(validToken)
    .withMessage('This link is invalid or has expired.');

function validate(chains, locations, { requireValues = false } = {}) {
  return [
    checkExact(chains, { locations, message: 'Unexpected input field.' }),
    (req, _res, next) => {
      const result = validationResult(req);
      if (!result.isEmpty()) {
        const fields = Object.fromEntries(
          result
            .array({ onlyFirstError: true })
            .map((error) => [
              error.type === 'field' ? error.path : 'request',
              error.msg,
            ]),
        );
        throw new IdentityError(422, { fields });
      }
      const values = matchedData(req, { locations });
      if (requireValues && !Object.keys(values).length) {
        throw new IdentityError(422, {
          fields: { request: 'Enter at least one field to update.' },
        });
      }
      req.validated = values;
      next();
    },
  ];
}

export const identityValidation = {
  registration: validate([name(), email(), password()], ['body']),
  login: validate(
    [
      email(),
      body('password')
        .custom(
          (value) =>
            typeof value === 'string' &&
            value.length > 0 &&
            Buffer.byteLength(value) <= 72,
        )
        .withMessage('Enter your password using at most 72 UTF-8 bytes.'),
    ],
    ['body'],
  ),
  email: validate([email()], ['body']),
  token: validate([token()], ['body']),
  reset: validate([token(), password()], ['body']),
  profile: validate(
    [
      name().optional(),
      body('phone')
        .optional()
        .custom(
          (value) =>
            value === null ||
            (typeof value === 'string' &&
              /^[+0-9 ()-]{0,25}$/.test(value) &&
              (!value.trim() || /[0-9]/.test(value))),
        )
        .withMessage('Enter a valid phone number up to 25 characters.')
        .bail()
        .customSanitizer((value) => value?.trim() || null),
      body('emailAlerts')
        .optional()
        .custom((value) => typeof value === 'boolean')
        .withMessage('Choose on or off.'),
    ],
    ['body'],
    { requireValues: true },
  ),
  users: validate(
    [
      query('role')
        .optional()
        .custom((value) => roles.includes(value))
        .withMessage('Choose a valid role.'),
      query('active')
        .optional()
        .custom((value) => value === 'true' || value === 'false')
        .withMessage('Choose an activation state.')
        .bail()
        .customSanitizer((value) => value === 'true'),
      query('page')
        .optional()
        .isString()
        .bail()
        .isInt({ min: 1, max: 21474836 })
        .toInt(),
      query('limit')
        .optional()
        .isString()
        .bail()
        .isInt({ min: 1, max: 100 })
        .toInt(),
    ],
    ['query'],
  ),
  activate: validate(
    [
      param('id').custom(validId).withMessage('Enter a valid account ID.'),
      body('active')
        .custom((value) => typeof value === 'boolean')
        .withMessage('Choose an activation state.'),
    ],
    ['body', 'params'],
  ),
};
