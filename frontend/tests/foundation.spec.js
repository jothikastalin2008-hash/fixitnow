import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function expectNoPageOverflow(page) {
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth,
  );
  expect(overflow).toBe(false);
}

async function expectVisibleFocus(locator) {
  await expect(locator).toBeFocused();
  const style = await locator.evaluate((element) => {
    const computed = getComputedStyle(element);
    return { width: computed.outlineWidth, style: computed.outlineStyle };
  });
  expect(style.style).toBe('solid');
  expect(parseFloat(style.width)).toBeGreaterThanOrEqual(2);
}

test.describe('T17 at 320 px', () => {
  test.use({ viewport: { width: 320, height: 760 }, reducedMotion: 'reduce' });

  test('landing has visible keyboard focus and real role links', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Maintenance, made clear.',
    );
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to main content' });
    await expectVisibleFocus(skip);
    await page.keyboard.press('Enter');
    await expect(page.getByRole('main')).toBeFocused();
    await expectNoPageOverflow(page);
    await expect(
      page.getByRole('link', { name: /open .* preview/i }),
    ).toHaveCount(3);
    const analysis = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();
    expect(analysis.violations).toEqual([]);
  });

  for (const role of ['Resident', 'Staff', 'Admin']) {
    test(`${role} drawer works by keyboard and the guide fits`, async ({
      page,
    }) => {
      await page.goto(`/preview/${role.toLowerCase()}`);
      await expect(
        page.getByRole('heading', { name: `${role} dashboard` }),
      ).toBeVisible();
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');
      const toggle = page.getByRole('button', { name: 'Menu' });
      await expectVisibleFocus(toggle);
      await page.keyboard.press('Enter');
      const drawer = page.getByRole('dialog');
      await expect(drawer).toBeVisible();
      await expectVisibleFocus(drawer.getByRole('button', { name: 'Close' }));
      await expectNoPageOverflow(page);
      await page.keyboard.press('Escape');
      await expect(drawer).toBeHidden();
      await expectVisibleFocus(toggle);
      await page.keyboard.press('Enter');
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');
      const guide = drawer.getByRole('link', { name: 'Workspace guide' });
      await expectVisibleFocus(guide);
      await page.keyboard.press('Enter');
      await expect(drawer).toBeHidden();
      await expect(
        page.getByRole('heading', { name: `${role} workspace guide` }),
      ).toBeVisible();
      await expectNoPageOverflow(page);
      await expect(page.getByRole('table')).toBeVisible();
      const area = page.getByRole('button', { name: 'Area' });
      await area.focus();
      await page.keyboard.press('Enter');
      await expect(
        page.getByRole('columnheader', { name: 'Area' }),
      ).toHaveAttribute('aria-sort', 'ascending');
      await page.getByRole('searchbox').fill('no match');
      await page.getByRole('searchbox').press('Enter');
      await expect(page.getByRole('status')).toHaveText('0 areas found');
      await expect(page.getByText('No results.')).toBeVisible();
      const analysis = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
        .analyze();
      expect(analysis.violations).toEqual([]);
    });
  }
});

test('tablet uses the drawer and desktop exposes a 240 px sidebar', async ({
  page,
}) => {
  await page.setViewportSize({ width: 768, height: 900 });
  await page.goto('/preview/resident');
  await expect(page.getByRole('button', { name: 'Menu' })).toBeVisible();
  await expectNoPageOverflow(page);
  await page.setViewportSize({ width: 992, height: 900 });
  await expect(page.getByRole('button', { name: 'Menu' })).toBeHidden();
  const sidebar = page.getByRole('complementary');
  await expect(sidebar).toBeVisible();
  expect((await sidebar.boundingBox()).width).toBe(240);
  await expectNoPageOverflow(page);
});

test('platform status calls the running API through the Vite proxy and recovers after failure', async ({
  page,
}) => {
  await page.goto('/status');
  await expect(page.getByRole('status')).toHaveText('Operational');
  const fail = (route) => route.abort();
  await page.route('**/health', fail);
  await page.getByRole('button', { name: 'Check again' }).click();
  await expect(page.getByRole('alert')).toContainText('Unavailable');
  await page.unroute('**/health', fail);
  await page.getByRole('button', { name: 'Check again' }).click();
  await expect(page.getByRole('status')).toHaveText('Operational');
});
