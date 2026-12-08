import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// The nodevu page's release-line chart, against whatever @nodevu/static the build installed. v20 Iron is in every
// version of that data, and it ended on Apr 30, 2026, so its detail reads the same whenever the site is built.
const detail = (page: Page, id: string) => page.locator(`.detail#${id}`);

for (const colorScheme of ['light', 'dark'] as const) {
	test.describe(`${colorScheme} theme`, () => {
		test.use({ colorScheme });

		test('the nodevu chart passes axe and fits the page', async ({ page }) => {
			await page.goto('/nodevu/');

			await expect(page.getByRole('heading', { level: 2, name: 'release lines' })).toBeVisible();
			await expect(page.getByRole('group', { name: /^Node\.js release lines, \d{4} to \d{4}$/ })).toBeVisible();
			expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(
				0
			);

			const { violations } = await new AxeBuilder({ page })
				.withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
				.analyze();

			expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.target).join(', ')}`)).toEqual([]);
		});
	});
}

test('a #v20 link opens that line, and picking another line updates the link', async ({ page, isMobile }) => {
	await page.goto('/nodevu/#v20');

	await expect(detail(page, 'v20')).toBeVisible();
	await expect(detail(page, 'v20')).toContainText('v20 Iron');
	await expect(detail(page, 'v20')).toContainText('end of life since apr 30, 2026');
	await expect(page.locator('.row.active text')).toHaveText('v20 Iron');

	test.skip(isMobile, 'no keyboard on the phone project');
	await page.getByRole('group', { name: /^Node\.js release lines/ }).focus();
	await page.keyboard.press('ArrowDown');
	await expect(page).toHaveURL(/#v19$/);
	await expect(detail(page, 'v19')).toBeVisible();
	await expect(detail(page, 'v20')).toBeHidden();
});

test('a link in the table opens its line', async ({ page }) => {
	await page.goto('/nodevu/');

	await page.getByText('every line as a table').click();
	await page.getByRole('link', { name: 'v20', exact: true }).click();
	await expect(page).toHaveURL(/#v20$/);
	await expect(detail(page, 'v20')).toBeVisible();
});

test.describe('without JavaScript', () => {
	test.use({ javaScriptEnabled: false });

	test('the whole chart is in the page, and a #v20 link still opens its line', async ({ page }) => {
		await page.goto('/nodevu/#v20');

		await expect(page.getByText(/^on \w{3} \d{1,2}, \d{4}, /)).toBeVisible();
		expect(await page.locator('[data-row]').count()).toBeGreaterThan(20);
		await expect(detail(page, 'v20')).toBeVisible();
		await expect(page.locator('.detail:visible')).toHaveCount(1);
	});
});
