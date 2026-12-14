import { expect, test } from '@playwright/test';

test('media coverage stays separate from research posts and references published releases', async ({ page }) => {
  await page.goto('/models/');
  const releases = await page.locator('main .content-card h2 a').evaluateAll(links =>
    links.map(a => a.getAttribute('href')!.split('/')[2]));
  await page.goto('/blog/');
  await expect(page.locator('.coverage')).toHaveCount(0);
  await page.getByRole('navigation', { name: 'Blog sections' }).getByRole('link', { name: 'Media coverage' }).click();
  await expect(page.locator('main h1')).toHaveText('Media coverage');
  const rows = page.locator('.coverage li');
  const publishers = await rows.evaluateAll(items => items.map(row => row.dataset.source!));
  expect([...new Set(publishers)].sort()).toEqual(['JiQizhixin', 'QbitAI', 'Yicai']);
  await expect(page.locator('.entry-count')).toHaveText(`${publishers.length} stories`);
  const projects = await rows.evaluateAll(items => items.map(row => row.dataset.project!));
  expect(releases).toEqual(expect.arrayContaining([...new Set(projects)]));
  const dates = await rows.locator('time').evaluateAll(items => items.map(item => item.getAttribute('datetime')));
  expect(dates).toEqual([...dates].sort().reverse());
  const links = await rows.locator('h2 a').evaluateAll(items => items.map(item => item.getAttribute('href')));
  expect(new Set(links).size).toBe(links.length);
  expect(links.every(url => url?.startsWith('https://'))).toBe(true);
});

test('project and outlet filters survive switching to Chinese and reloading', async ({ page }) => {
  await page.goto('/blog/media/');
  const project = page.locator('select[name="project"]');
  const source = page.locator('select[name="source"]');
  await project.selectOption('llada-image');
  await source.selectOption('JiQizhixin');
  await page.getByRole('link', { name: '中文' }).click();
  await page.reload();
  await expect(page.locator('main h1')).toHaveText('媒体报道');
  await expect(page.getByRole('link', { name: '研究动态' })).toHaveAttribute('href', '/blog/');
  await expect(project).toHaveValue('llada-image');
  await expect(source).toHaveValue('JiQizhixin');
  const visible = page.locator('.coverage li:visible');
  await expect(visible).toHaveCount(1);
  await expect(visible).toContainText('机器之心');
  await expect(visible).toContainText('LLaDA-Image');
  await source.selectOption('');
  await project.selectOption('llada-2-2');
  await expect(visible).toHaveCount(2);
  await expect(page.locator('.entry-count')).toHaveText('2 篇');
});

test('retired media filters fall back to the curated list', async ({ page }) => {
  await page.goto('/blog/media/zh/?project=ubtree&source=Beating+AI');
  await expect(page.locator('select[name="source"]')).toBeVisible();
  await expect(page).toHaveURL(/\/blog\/media\/zh\/$/);
  await expect(page.locator('.coverage li:visible')).toHaveCount(await page.locator('.coverage li').count());
  await expect(page.locator('select[name="source"] option')).toHaveText(['全部媒体', '机器之心', '量子位', '第一财经']);
});
