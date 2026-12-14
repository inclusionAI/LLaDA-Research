import { expect, test } from '@playwright/test';

const recentPosts = ['/blog/ubtree/', '/blog/code-world-model-2/'];

test('homepage lists dated research updates in descending order', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'LLaDA Research' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Latest research' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Research index' })).toBeVisible();

  const rows = page.locator('.updates li');
  const links = await rows.locator('h3 a').evaluateAll((items) => items.map((item) => item.getAttribute('href')));
  expect(links).toEqual(expect.arrayContaining(recentPosts));
  const dates = await rows.locator('time').evaluateAll((items) => items.map((item) => Date.parse(item.getAttribute('datetime') ?? '')));
  expect(dates).toHaveLength(links.length);
  expect(dates.every(Number.isFinite)).toBe(true);
  expect(dates).toEqual(dates.toSorted((a, b) => b - a));
  for (const row of await rows.all()) {
    await expect(row.locator('p')).toHaveText(/\S/);
  }
});

test('blog archive links to both research updates', async ({ page }) => {
  for (const path of recentPosts) {
    await page.goto('/blog/');
    await page.locator(`main a[href="${path}"]`).first().click();
    await expect(page).toHaveURL(new RegExp(`${path}?$`));
    await expect(page.locator('main h1')).toBeVisible();
    await expect(page.locator('.prose')).toContainText(/\S/);
  }
});

test('site chrome uses the approved black LLaDA wordmark through base-safe paths', async ({ page }) => {
  await page.goto('/');

  const headerLogo = page.locator('.site-header [data-brand-logo]');
  const footerLogo = page.locator('.site-footer [data-brand-logo]');
  await expect(headerLogo).toBeVisible();
  await expect(footerLogo).toBeVisible();
  await expect(headerLogo).toHaveAttribute('src', /\/llada-logo-black\.svg$/);
  await expect(footerLogo).toHaveAttribute('src', /\/llada-logo-black\.svg$/);
  await expect(page.locator('.brand-mark')).toHaveCount(0);

  const headerBox = await headerLogo.boundingBox();
  expect(headerBox).not.toBeNull();
  expect(headerBox!.width / headerBox!.height).toBeGreaterThan(3);
});

test('site uses the official InclusionAI browser icon', async ({ page }) => {
  await page.goto('/');

  const favicon = page.locator('link[rel="icon"]');
  await expect(favicon).toHaveAttribute('type', 'image/png');
  await expect(favicon).toHaveAttribute('href', 'https://www.inclusion-ai.org/img/favicon.png');
});

test('main headings and body use the same sans-serif family across the site', async ({ page }) => {
  for (const path of ['/', '/models/', '/papers/', '/blog/', '/about/', '/404.html', '/models/llada-2-2/', '/blog/ubtree/']) {
    await page.goto(path);
    const heading = page.locator('main h1');
    await expect(heading, path).toBeVisible();
    const styles = await heading.evaluate((element) => {
      const body = getComputedStyle(document.body);
      const title = getComputedStyle(element);
      const firstFamily = (family: string) => family.split(',')[0].replace(/["']/g, '').trim();
      return {
        body: firstFamily(body.fontFamily), title: firstFamily(title.fontFamily),
        titleStack: title.fontFamily, bodySize: parseFloat(body.fontSize), titleSize: parseFloat(title.fontSize),
      };
    });
    expect(styles.titleStack, path).toMatch(/sans-serif|system-ui/i);
    expect(styles.title, path).toBe(styles.body);
    expect(styles.titleSize, path).toBeGreaterThan(styles.bodySize);
    expect(styles.bodySize, path).toBeGreaterThanOrEqual(16);
  }
});

test('paper archive uses contribution-first copy', async ({ page }) => {
  await page.goto('/papers/');
  await expect(page.getByText(
    'Introduces token editing to accelerate text diffusion',
  )).toBeVisible();
  await expect(page.getByText(
    'Scales discrete diffusion language models to 100B parameters',
  )).toBeVisible();
});

test('latest research covers load in two desktop columns and a mobile stack', async ({ page }) => {
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const cards = page.locator('.updates li');
    expect(await cards.count()).toBeGreaterThanOrEqual(2);
    for (const card of await cards.all()) {
      const cover = card.locator('img');
      await cover.scrollIntoViewIfNeeded();
      await expect(cover).toBeVisible();
      await expect.poll(() => cover.evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)).toBe(true);
      await expect(card.getByRole('heading')).toBeVisible();
      await expect(card.locator('p')).toBeVisible();
    }
    const boxes = await cards.evaluateAll((items) => items.map((item) => item.getBoundingClientRect().toJSON()));
    const [first, second] = boxes;
    if (width === 1440) {
      expect(second.left).toBeGreaterThanOrEqual(first.right - 1);
      expect(second.top).toBeCloseTo(first.top, 0);
    } else {
      expect(second.left).toBeCloseTo(first.left, 0);
      expect(second.top).toBeGreaterThanOrEqual(first.bottom - 1);
    }
    for (const box of boxes) {
      expect(box.right).toBeLessThanOrEqual(width + 1);
    }
  }
});

test('research index filters with the keyboard and restores both collections', async ({ page }) => {
  await page.goto('/');
  const filters = page.locator('form.index-filters');
  const all = filters.getByRole('radio', { name: 'All', exact: true });
  const models = filters.getByRole('radio', { name: 'Models', exact: true });
  const publications = filters.getByRole('radio', { name: 'Publications', exact: true });
  const modelRows = page.locator('li[data-kind="Models"]:visible');
  const paperRows = page.locator('li[data-kind="Publications"]:visible');
  await expect(all).toBeChecked();
  const modelCount = await modelRows.count();
  const paperCount = await paperRows.count();
  expect(modelCount).toBeGreaterThan(0);
  expect(paperCount).toBeGreaterThan(0);

  await all.focus();
  await page.keyboard.press('ArrowRight');
  await expect(models).toBeFocused();
  await expect(models).toBeChecked();
  await expect(modelRows).toHaveCount(modelCount);
  await expect(paperRows).toHaveCount(0);

  await page.keyboard.press('ArrowRight');
  await expect(publications).toBeChecked();
  await expect(modelRows).toHaveCount(0);
  await expect(paperRows).toHaveCount(paperCount);

  await page.keyboard.press('ArrowLeft');
  await expect(models).toBeChecked();
  await page.keyboard.press('ArrowLeft');
  await expect(all).toBeChecked();
  await expect(modelRows).toHaveCount(modelCount);
  await expect(paperRows).toHaveCount(paperCount);
});

test('primary navigation exposes the archives and research repository', async ({ page, isMobile }) => {
  await page.goto('/');
  if (isMobile) {
    await page.getByLabel('Open navigation').click();
  }

  const navigation = page.getByRole('navigation', {
    name: isMobile ? 'Mobile navigation' : 'Primary navigation',
  });
  await expect(navigation.getByRole('link', { name: 'Publications', exact: true })).toHaveAttribute('href', '/papers/');
  const repository = 'https://github.com/inclusionAI/LLaDA-Research';
  await expect(navigation.getByRole('link', { name: /GitHub/ })).toHaveAttribute('href', repository);
  await expect(page.locator('footer').getByRole('link', { name: /GitHub/ })).toHaveAttribute('href', repository);
  await expect(navigation.getByRole('link', { name: 'Papers', exact: true })).toHaveCount(0);
  await expect(navigation.getByRole('link', { name: 'Blog', exact: true })).toHaveAttribute('href', '/blog/');
});

test('publication labels are consistent across recovery pages', async ({ page }) => {
  await page.goto('/404.html');
  const recovery = page.getByRole('navigation', { name: 'Page recovery' });
  await expect(recovery.getByRole('link', { name: 'Publications', exact: true })).toHaveAttribute('href', '/papers/');
  await expect(recovery.getByRole('link', { name: 'Blog', exact: true })).toHaveAttribute('href', '/blog/');
});

test('mobile navigation opens and closes without obscuring the page afterwards', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'mobile layout assertion');
  await page.goto('/');
  const toggle = page.getByLabel('Open navigation');
  await toggle.click();
  const menu = page.getByRole('navigation', { name: 'Mobile navigation' });
  const models = menu.getByRole('link', { name: 'Models', exact: true });
  await expect(models).toBeVisible();
  expect(await models.evaluate(link => parseFloat(getComputedStyle(link).fontSize))).toBeGreaterThanOrEqual(18);
  await expect(menu.locator('[aria-current="page"]')).toHaveText('Research');
  await page.getByLabel('Close navigation').click();
  await expect(menu).toBeHidden();

  await toggle.click();
  await models.focus();
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(toggle).toBeFocused();

  await toggle.click();
  const currentUrl = page.url();
  const bounds = await menu.boundingBox();
  await page.touchscreen.tap(100, Math.ceil(bounds!.y + bounds!.height + 30));
  await expect(menu).toBeHidden();
  await expect(page).toHaveURL(currentUrl);
});

test('mobile archive cards reserve the full row for readable copy', async ({ page }) => {
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    for (const path of ['/papers/', '/models/', '/blog/']) {
      await page.goto(path);
      const card = page.locator('.content-card').first();
      const copy = card.locator('.card-copy');
      const [cardBox, copyBox] = await Promise.all([card.boundingBox(), copy.boundingBox()]);
      expect(cardBox, `${path} card at ${width}px`).not.toBeNull();
      expect(copyBox, `${path} copy at ${width}px`).not.toBeNull();
      expect(copyBox!.width / cardBox!.width, `${path} copy measure at ${width}px`).toBeGreaterThanOrEqual(0.85);
      const hasArt = await card.locator('.card-art').count();
      if (hasArt > 0) {
        expect(copyBox!.y, `${path} copy should follow its compact art band at ${width}px`).toBeGreaterThan(cardBox!.y);
      } else {
        expect(copyBox!.y, `${path} copy starts at card top at ${width}px`).toBeGreaterThanOrEqual(cardBox!.y);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        await page.evaluate(() => document.documentElement.clientWidth + 1),
      );
    }
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/papers/');
  const title = page.locator('.content-card h2').first();
  const titleLines = await title.evaluate((element) => {
    const lineHeight = Number.parseFloat(getComputedStyle(element).lineHeight);
    return element.getBoundingClientRect().height / lineHeight;
  });
  expect(titleLines).toBeLessThanOrEqual(4.1);
});

test('related research spans the full desktop detail grid', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/papers/llada-2-0/');

  const [proseBox, relatedBox] = await Promise.all([
    page.locator('.prose').boundingBox(),
    page.locator('.related').boundingBox(),
  ]);
  expect(proseBox).not.toBeNull();
  expect(relatedBox).not.toBeNull();
  expect(relatedBox!.width).toBeGreaterThanOrEqual(proseBox!.width * 0.9);
});

test('detail pages keep titles, summaries and body copy distinct', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/papers/llada-2-0/');

  const metrics = await page.evaluate(() => {
    const style = (selector: string) => getComputedStyle(document.querySelector<HTMLElement>(selector)!);
    const size = (selector: string) => Number.parseFloat(style(selector).fontSize);
    const lineRatio = (selector: string) => (
      Number.parseFloat(style(selector).lineHeight) / Number.parseFloat(style(selector).fontSize)
    );

    return {
      title: size('.content-header h1'),
      summary: size('.content-summary'),
      prose: size('.prose'),
      metadata: size('.content-meta'),
      summaryLineRatio: lineRatio('.content-summary'),
      proseMeasure: document.querySelector<HTMLElement>('.prose')!.getBoundingClientRect().width,
      resourceHeight: document.querySelector<HTMLElement>('.resource-link')!.getBoundingClientRect().height,
    };
  });

  expect(metrics.title).toBeGreaterThan(metrics.summary);
  expect(metrics.summary).toBeGreaterThan(metrics.prose);
  expect(metrics.prose).toBeGreaterThanOrEqual(16);
  expect(metrics.metadata).toBeGreaterThanOrEqual(12);
  expect(metrics.summaryLineRatio).toBeGreaterThanOrEqual(1.4);
  expect(metrics.proseMeasure).toBeLessThanOrEqual(800);
  expect(metrics.resourceHeight).toBeGreaterThanOrEqual(44);
});

test('long detail titles wrap within the viewport on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/papers/llada-2-2/');

  const title = await page.locator('.content-header h1').evaluate((element) => {
    const style = getComputedStyle(element);
    const box = element.getBoundingClientRect();
    const lineHeight = Number.parseFloat(style.lineHeight);
    return {
      fontSize: Number.parseFloat(style.fontSize),
      lineCount: box.height / lineHeight,
      fitsViewport: element.scrollWidth <= element.clientWidth + 1 && box.right <= document.documentElement.clientWidth + 1,
    };
  });

  expect(title.fontSize).toBeGreaterThanOrEqual(20);
  expect(title.lineCount).toBeGreaterThan(1);
  expect(title.fitsViewport).toBe(true);
});

test('brand links meet the global touch-target minimum', async ({ page }) => {
  await page.goto('/models/');
  const targets = await page.locator(
    '.brand:visible, .desktop-nav > a:visible, .content-card h2 a:visible, .compact .resource-link:visible',
  ).evaluateAll((elements) => elements.map((element) => {
    const box = element.getBoundingClientRect();
    return { width: box.width, height: box.height };
  }));
  expect(targets.every(({ width, height }) => width >= 44 && height >= 44)).toBe(true);
});

test('footer links and copyright text meet WCAG AA contrast', async ({ page }) => {
  await page.goto('/');
  const contrasts = await page.locator('.footer-nav a, .site-footer small').evaluateAll((elements) => elements.map((element) => {
    const channels = (value: string) => value.match(/[\d.]+/g)!.slice(0, 3).map(Number);
    const luminance = (value: string) => {
      const linear = channels(value).map((channel) => {
        const normalized = channel / 255;
        return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
    };
    const foreground = luminance(getComputedStyle(element).color);
    const background = luminance(getComputedStyle(element.closest('.site-footer')!).backgroundColor);
    return (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05);
  }));
  expect(contrasts.every((contrast) => contrast >= 4.5)).toBe(true);
});

test('citation live status meets WCAG AA contrast', async ({ page }) => {
  await page.goto('/papers/llada-2-0/');
  const contrast = await page.locator('.copy-status').evaluate((element) => {
    const channels = (value: string) => value.match(/[\d.]+/g)!.slice(0, 3).map(Number);
    const luminance = (value: string) => {
      const linear = channels(value).map((channel) => {
        const normalized = channel / 255;
        return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
    };
    const resolveBackground = (el: Element): string => {
      let node: Element | null = el;
      while (node) {
        const color = getComputedStyle(node).backgroundColor;
        if (color && !color.startsWith('rgba(0, 0, 0, 0') && color !== 'transparent') return color;
        node = node.parentElement;
      }
      return 'rgb(255, 255, 255)';
    };
    const foreground = luminance(getComputedStyle(element).color);
    const background = luminance(resolveBackground(element));
    return (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05);
  });
  expect(contrast).toBeGreaterThanOrEqual(4.5);
});

test('research archives keep titles and summaries readable at desktop and mobile widths', async ({ page }) => {
  for (const width of [360, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ['/models/', '/papers/', '/blog/']) {
      await page.goto(path);
      const card = page.locator('[data-filter-card]').first();
      const title = card.getByRole('heading', { level: 2 });
      const summary = card.locator('p').first();
      const size = (node: Element) => parseFloat(getComputedStyle(node).fontSize);
      const titleSize = await title.evaluate(size);
      const summarySize = await summary.evaluate(size);
      expect(titleSize, path).toBeGreaterThan(summarySize);
      expect(summarySize, path).toBeGreaterThanOrEqual(14);
      await expect(card.locator('time'), path).toBeVisible();
    }
  }
});

test('primary content routes are reachable', async ({ page }) => {
  for (const path of ['/models/', '/papers/', '/blog/', '/about/']) {
    const response = await page.goto(path);
    expect(response?.ok(), path).toBeTruthy();
  }
});

test('paper archive exposes exactly the publications with InclusionAI participation', async ({ page }) => {
  await page.goto('/papers/');

  const cards = page.locator('[data-filter-card]');
  await expect(cards).toHaveCount(6);
  const expectedTitles = [
    'LLaDA2.0: Scaling Up Diffusion Language Models to 100B',
    'LLaDA2.1: Speeding Up Text Diffusion via Token Editing',
    'LLaDA2.2: Enabling Agentic Diffusion Language Models via Levenshtein Editing',
    'LLaDA2.0-Uni: Unifying Multimodal Understanding and Generation with Diffusion Large Language Model',
    'LLaDA-MoE: A Sparse MoE Diffusion Language Model',
    'LLaDA MoE v2: Scaling Mixture-of-Experts Diffusion Language Models',
  ];
  const titles = await cards.locator('h2').allTextContents();
  expect(titles.toSorted()).toEqual(expectedTitles.toSorted());
});

test('paper detail routes with InclusionAI participation are reachable', async ({ page }) => {
  for (const path of [
    '/papers/llada-2-0/',
    '/papers/llada-2-1/',
    '/papers/llada-2-2/',
    '/papers/llada-2-0-uni/',
    '/papers/llada-moe-v2/',
    '/papers/llada-moe/',
  ]) {
    const response = await page.goto(path);
    expect(response?.ok(), path).toBeTruthy();
    await expect(page.locator('main h1').first()).toBeVisible();
  }
});

test('research detail metadata states participating organizations', async ({ page }) => {
  for (const path of ['/models/llada-moe-v2/', '/papers/llada-moe-v2/']) {
    await page.goto(path);
    await expect(page.locator('.content-meta')).toContainText('Research with InclusionAI');
  }
});

test('complete llada lineage shows corrected publication dates', async ({ page }) => {
  await page.goto('/papers/');

  const cards = page.locator('[data-filter-card]');
  await expect(cards.filter({
    has: page.getByRole('heading', { name: 'LLaDA2.0: Scaling Up Diffusion Language Models to 100B', exact: true }),
  }).getByText('Dec 10, 2025', { exact: true })).toBeVisible();
  await expect(cards.filter({
    has: page.getByRole('heading', { name: 'LLaDA2.1: Speeding Up Text Diffusion via Token Editing', exact: true }),
  }).getByText('Feb 9, 2026', { exact: true })).toBeVisible();
});

test('model archive exposes six concrete models with InclusionAI participation', async ({ page }) => {
  await page.goto('/models/');

  const cards = page.locator('[data-filter-card]');
  await expect(cards).toHaveCount(6);
  const expectedTitles = [
    'LLaDA2.0',
    'LLaDA2.1',
    'LLaDA2.2',
    'LLaDA MoE v2',
    'LLaDA2.0-Uni',
    'LLaDA-MoE 7B-A1B',
  ];
  const titles = await cards.locator('h2').allTextContents();
  expect(titles.toSorted()).toEqual(expectedTitles.toSorted());
});

test('model detail routes with InclusionAI participation are reachable', async ({ page }) => {
  for (const path of [
    '/models/llada-moe-7b-a1b/',
    '/models/llada-2-0/',
    '/models/llada-2-1/',
    '/models/llada-2-2/',
    '/models/llada-moe-v2/',
    '/models/llada-2-0-uni/',
  ]) {
    const response = await page.goto(path);
    expect(response?.ok(), path).toBeTruthy();
    await expect(page.locator('main h1').first()).toBeVisible();
  }
});

test('model detail pages enumerate checkpoint releases', async ({ page }) => {
  const cases = [
    {
      path: '/models/llada-moe-7b-a1b/',
      checkpoints: [
        'https://huggingface.co/inclusionAI/LLaDA-MoE-7B-A1B-Base',
        'https://huggingface.co/inclusionAI/LLaDA-MoE-7B-A1B-Instruct',
      ],
    },
    {
      path: '/models/llada-2-0/',
      checkpoints: [
        'https://huggingface.co/inclusionAI/LLaDA2.0-mini',
        'https://huggingface.co/inclusionAI/LLaDA2.0-flash',
        'https://huggingface.co/inclusionAI/LLaDA2.0-mini-CAP',
        'https://huggingface.co/inclusionAI/LLaDA2.0-flash-CAP',
      ],
    },
    {
      path: '/models/llada-2-1/',
      checkpoints: [
        'https://huggingface.co/inclusionAI/LLaDA2.1-mini',
        'https://huggingface.co/inclusionAI/LLaDA2.1-flash',
      ],
    },
    {
      path: '/models/llada-2-2/',
      checkpoints: ['https://huggingface.co/inclusionAI/LLaDA2.2-flash'],
    },
  ];

  for (const { path, checkpoints } of cases) {
    await page.goto(path);
    await expect(page.locator('.prose').getByRole('heading', {
      name: 'Checkpoints',
      exact: true,
      level: 2,
    })).toBeVisible();
    const links = page.locator('.prose h2 + ul > li > a');
    await expect(links).toHaveCount(checkpoints.length);
    for (let index = 0; index < checkpoints.length; index += 1) {
      await expect(links.nth(index)).toHaveAttribute('href', checkpoints[index]);
    }
  }
});

test('llada 2 model resources link checkpoints and official collections', async ({ page }) => {
  for (const { path, model, collection } of [
    {
      path: '/models/llada-2-0/',
      model: 'https://huggingface.co/inclusionAI/LLaDA2.0-flash',
      collection: 'https://huggingface.co/collections/inclusionAI/llada20',
    },
    {
      path: '/models/llada-2-1/',
      model: 'https://huggingface.co/inclusionAI/LLaDA2.1-flash',
      collection: 'https://huggingface.co/collections/inclusionAI/llada21',
    },
  ]) {
    await page.goto(path);
    await expect(page.locator('.prose').getByRole('link', { name: 'official collection' }))
      .toHaveAttribute('href', collection);
    await expect(page.getByRole('navigation', { name: 'External resources' })
      .getByRole('link', { name: 'Models' })).toHaveAttribute('href', model);
  }
});

test('llada moe 7b-a1b omits unverified repository links', async ({ page }) => {
  await page.goto('/models/llada-moe-7b-a1b/');
  const resources = page.getByRole('navigation', { name: 'External resources' });
  await expect(resources.getByRole('link', { name: 'Project' })).toHaveCount(0);
  await expect(resources.getByRole('link', { name: 'Code' })).toHaveCount(0);
});

test('excluded research routes return 404', async ({ page }) => {
  for (const path of [
    '/models/illada-8b/',
    '/models/llada-8b/',
    '/models/llada-1-5/',
    '/models/llada-2-x/',
    '/papers/improved-large-language-diffusion-models/',
    '/papers/large-language-diffusion-models/',
    '/papers/llada-1-5/',
  ]) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(404);
    await expect(page.getByRole('heading', { name: 'Page not found.' })).toBeVisible();
  }
});

test('404 page offers recovery links', async ({ page }) => {
  await page.goto('/404.html');
  await expect(page.getByRole('heading', { name: 'Page not found.' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Back to home' })).toBeVisible();
});

test('mobile homepage does not overflow horizontally', async ({ page }) => {
  await page.goto('/');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(overflow).toBe(false);
});
