import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const backend = fileURLToPath(new URL('../../backend', import.meta.url));
const key = `m2b-${randomBytes(6).toString('hex')}`;
const password = randomBytes(16).toString('hex');
const updatedPassword = randomBytes(16).toString('hex');
const email = (role) => `${key}-${role}@example.test`;

function fixtures(operation) {
  execFileSync(
    process.execPath,
    ['--env-file=.env.test', 'tests/fixtures/browser-accounts.js', operation],
    {
      cwd: backend,
      input: JSON.stringify({ key, password }),
    },
  );
}

test.beforeAll(() => fixtures('create'));
test.afterAll(() => fixtures('cleanup'));

async function linkFor(request, address) {
  let link;
  await expect
    .poll(
      async () => {
        const response = await request.get('http://127.0.0.1:3127/inbox', {
          params: { address },
          headers: {
            Authorization: `Bearer ${process.env.PLAYWRIGHT_MAIL_KEY}`,
          },
        });
        if (!response.ok()) return false;
        link = (await response.json()).link;
        return Boolean(link);
      },
      { message: 'Expected captured account email' },
    )
    .toBe(true);
  return link;
}

async function signIn(page, address, secret = password) {
  await page.goto('/login');
  await page.getByLabel('Email address').fill(address);
  await page.getByLabel('Password', { exact: true }).fill(secret);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

async function fits(page) {
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= 320),
  ).toBe(true);
}

test('320 px resident journeys use real registration, mailbox verification, reset, profile, and sign out', async ({
  page,
  request,
  context,
}) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/register');
  await fits(page);
  await page.getByLabel('Full name').fill('Browser Resident');
  await page.getByLabel('Email address').fill(email('resident'));
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByLabel('Password', { exact: true }).press('Tab');
  const submit = page.getByRole('button', {
    name: 'Create a resident account',
  });
  await expect(submit).toBeFocused();
  expect(
    await submit.evaluate((node) => getComputedStyle(node).outlineStyle),
  ).toBe('solid');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status')).toContainText('Account created');
  const accessibility = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  expect(accessibility.violations).toEqual([]);

  await signIn(page, email('resident'));
  await expect(page.getByRole('alert')).toContainText('Verify your email');
  await page.goto(await linkFor(request, email('resident')));
  await page.getByRole('button', { name: 'Verify email' }).click();
  await expect(page.getByRole('status')).toContainText('Email verified');
  await signIn(page, email('resident'));
  await expect(page).toHaveURL(/\/resident$/);
  await expect(
    page.getByRole('heading', { name: 'Resident dashboard' }),
  ).toBeVisible();
  const cookie = (await context.cookies()).find(
    ({ name }) => name === '__Host-fixitnow_session',
  );
  expect(cookie).toMatchObject({
    httpOnly: true,
    secure: true,
    sameSite: 'Lax',
    path: '/',
  });
  await page.goto('/admin/users');
  await expect(page).toHaveURL(/\/resident$/);

  await page.getByRole('button', { name: 'Menu' }).click();
  await page
    .getByRole('dialog')
    .getByRole('link', { name: 'My profile' })
    .click();
  await page.getByLabel('Full name').fill('Resident Browser Updated');
  await page.getByRole('button', { name: 'Save profile' }).click();
  await expect(page.getByText('Profile saved.')).toBeVisible();
  await fits(page);
  await page.setViewportSize({ width: 1024, height: 760 });
  await expect(page.locator('.account-name')).toHaveText(
    'Resident Browser Updated',
  );
  await page.getByRole('link', { name: 'Settings' }).click();
  await page
    .getByRole('checkbox', { name: 'Receive maintenance email alerts' })
    .uncheck();
  await page.getByRole('button', { name: 'Save settings' }).click();
  await expect(
    page.getByText('Your notification preference was saved.'),
  ).toBeVisible();

  const staleTab = await context.newPage();
  await staleTab.goto('/resident/profile');
  await expect(staleTab.getByLabel('Full name')).toBeVisible();

  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto('/forgot-password');
  await page.getByLabel('Email address').fill(email('resident'));
  await page.getByRole('button', { name: 'Send email' }).click();
  await expect(page.getByRole('status')).toContainText(
    'If the account is eligible',
  );
  await page.goto(await linkFor(request, email('resident')));
  await page.getByLabel('New password').fill(updatedPassword);
  await page.getByRole('button', { name: 'Reset password' }).click();
  await expect(page.getByRole('status')).toContainText('Password reset');
  await staleTab.getByRole('button', { name: 'Save profile' }).click();
  await expect(staleTab.getByRole('alert')).toContainText(
    'Your session ended. Sign in again.',
  );
  await staleTab.close();
  await signIn(page, email('resident'), updatedPassword);
  await expect(page).toHaveURL(/\/resident$/);
  await page.goto('/resident/profile');
  await page.getByLabel('New email address').fill(email('new-address'));
  await page.getByRole('button', { name: 'Send confirmation' }).click();
  await expect(page.getByText(/Pending verification for/)).toContainText(
    email('new-address'),
  );
  await page.goto(await linkFor(request, email('new-address')));
  await page.getByRole('button', { name: 'Confirm email change' }).click();
  await expect(page.getByRole('status')).toContainText('Email updated');
  await signIn(page, email('new-address'), updatedPassword);
  await expect(page).toHaveURL(/\/resident$/);
  await page.getByRole('button', { name: 'Menu' }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Sign out' })
    .click();
  await expect(page).toHaveURL(/\/login$/);
  expect(
    (await context.cookies()).some(
      ({ name }) => name === '__Host-fixitnow_session',
    ),
  ).toBe(false);
  await fits(page);
});

test('verified Staff and Admin redirect to their workspace, and Users filters enforce the Staff safeguard', async ({
  page,
  context,
}) => {
  await signIn(page, email('staff'));
  await expect(page).toHaveURL(/\/staff$/);
  await expect(
    page.getByRole('heading', { name: 'Staff dashboard' }),
  ).toBeVisible();
  await context.clearCookies();
  await signIn(page, email('admin'));
  await expect(page).toHaveURL(/\/admin$/);
  await page.goto('/admin/users');
  await expect(page.getByRole('heading', { name: 'Users' })).toBeVisible();
  await page.getByLabel('Role').selectOption('Staff');
  await page.getByRole('button', { name: 'Apply filters' }).click();
  const staff = page
    .getByRole('row', { name: /Browser Staff/ })
    .filter({ hasText: email('staff') });
  await expect(staff).toContainText('Staff deactivation unavailable');
  await page.setViewportSize({ width: 320, height: 760 });
  await fits(page);
});
