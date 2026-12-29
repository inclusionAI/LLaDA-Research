import { expect, test } from '@playwright/test';

const recentPosts = ['/blog/llada3-live/', '/blog/ubtree/', '/blog/code-world-model-2/'];

test('homepage lists dated research updates in descending order', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'LLaDA Research', exact: true })).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1, name: 'Latest research' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Research index' })).toBeVisible();

  const rows = page.locator('.updates li');
  const links = await rows.locator('h2 a').evaluateAll((items) => items.map((item) => item.getAttribute('href')));
  expect(links).toEqual(expect.arrayContaining(recentPosts));
  const dates = await rows.locator('time').evaluateAll((items) => items.map((item) => Date.parse(item.getAttribute('datetime') ?? '')));
  expect(dates).toHaveLength(links.length);
  expect(dates.every(Number.isFinite)).toBe(true);
  expect(dates).toEqual(dates.toSorted((a, b) => b - a));
  for (const row of await rows.all()) {
    await expect(row.locator('p')).toHaveText(/\S/);
  }
});

test('blog archive links to recent research updates', async ({ page }) => {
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
  for (const path of ['/', '/404.html', '/models/llada-2-2/', '/papers/llada-2-2/', '/blog/ubtree/']) {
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
  const rows = page.getByRole('region', { name: 'Research index' }).getByRole('listitem');
  await expect(all).toBeChecked();
  await expect(rows).toHaveCount(10);
  await expect(rows.first()).toContainText('LLaDA3.0-Live');
  await expect(rows.first().getByRole('link', { name: 'Paper', exact: true })).toHaveAttribute('href', 'https://arxiv.org/abs/2612.44721');
  await expect(rows.nth(1)).toContainText('Code World Model 2.0');
  await expect(rows.nth(2)).toContainText('UBTree');
  const image = rows.filter({ hasText: 'LLaDA-Image' });
  await expect(image).toHaveCount(1);
  await expect(rows.nth(3)).toContainText('LLaDA-Image');
  await expect(image.getByRole('link', { name: 'Model', exact: true })).toHaveAttribute('href', '/models/llada-image/');
  await expect(image.getByRole('link', { name: 'Paper', exact: true })).toHaveAttribute('href', '/papers/llada-image/');
  await expect(image.getByRole('link', { name: 'Code', exact: true })).toHaveAttribute('href', 'https://github.com/inclusionAI/LLaDA-Image');
  const llada = rows.filter({ hasText: 'LLaDA2.1' });
  await expect(llada).toHaveCount(1);
  await expect(llada.getByRole('link', { name: 'Model', exact: true })).toHaveAttribute('href', '/models/llada-2-1/');
  await expect(llada.getByRole('link', { name: 'Paper', exact: true })).toHaveAttribute('href', '/papers/llada-2-1/');
  const ubtree = rows.filter({ hasText: 'UBTree' });
  await expect(ubtree).toHaveCount(1);
  await expect(ubtree.getByRole('link', { name: 'Model', exact: true })).toHaveAttribute('href', '/models/ubtree/');

  await all.focus();
  await page.keyboard.press('ArrowRight');
  await expect(models).toBeFocused();
  await expect(models).toBeChecked();
  await expect(rows).toHaveCount(10);
  await expect(ubtree.locator('[data-hf-compact]')).toHaveText(/\d/);
  await expect(image.locator('[data-hf-compact]')).toHaveText(/\d/);
  const values = await rows.locator('[data-view="Models"]').evaluateAll(links => links.map(link => Number(link.getAttribute('data-order'))));
  expect(values).toEqual(values.toSorted((a, b) => b - a));
  await expect(llada.getByRole('link', { name: 'LLaDA2.1' })).toHaveAttribute('href', '/models/llada-2-1/');

  await page.keyboard.press('ArrowRight');
  await expect(publications).toBeChecked();
  await expect(rows).toHaveCount(7);
  await expect(rows.first()).toContainText('LLaDA-Image');
  await expect(rows.nth(1)).toContainText('LLaDA MoE v2');
  await expect(llada.getByRole('link', { name: /LLaDA2.1/ })).toHaveAttribute('href', '/papers/llada-2-1/');

  await page.keyboard.press('ArrowLeft');
  await expect(models).toBeChecked();
  await page.keyboard.press('ArrowLeft');
  await expect(all).toBeChecked();
  await expect(rows).toHaveCount(10);
  await expect(rows.first()).toContainText('LLaDA3.0-Live');
});

test('blog posts that link to weights also have a corresponding model release', async ({ page }) => {
  await page.goto('/blog/');
  const releases = page.locator('.content-card:has(a[href^="https://huggingface.co/"]) h2 a');
  const posts = await releases.evaluateAll(links => links.map(link => link.getAttribute('href')!));
  expect(posts).toContain('/blog/ubtree/');
  expect(posts).toContain('/blog/llada3-live/');
  await page.goto('/');
  for (const post of posts) {
    const row = page.locator(`.index-rows li:has(a[href="${post}"])`);
    await expect(row.getByRole('link', { name: 'Model', exact: true })).toHaveAttribute('href', /^\/models\//);
  }
});

test('the index opens matching HF weights for LLaDA3.0-Live, LLaDA-Image and UBTree', async ({ page }) => {
  await page.route(hfApi, route => route.abort());
  for (const slug of ['llada3-live', 'llada-image', 'ubtree'] as const) {
    await page.goto('/');
    const row = page.locator(`[data-project="${slug}"]`);
    await row.getByRole('link', { name: 'Weights' }).click();
    const card = page.locator(`#weights-${slug}`);
    await expect(card.getByRole('heading')).toBeInViewport();
    await expect(card.locator('details[open]')).toHaveCount(1);
    await expect(card.locator('[data-hf-count]')).toHaveCount(modelCheckpoints[slug].length);
    await expect(card.locator('[data-hf-total]')).toBeVisible();
  }
});

test('LLaDA3.0-Live links the paper, report and interactive demos', async ({ page }) => {
  await page.goto('/blog/llada3-live/');
  const links = page.locator('.resource-panel');
  await expect(links.getByRole('link', { name: 'Paper', exact: true })).toHaveAttribute('href', 'https://arxiv.org/abs/2612.44721');
  await expect(links.getByRole('link', { name: 'PDF', exact: true })).toHaveAttribute('href', /\/research\/llada3-live\/LLaDA_Live\.pdf$/);
  await expect(links.getByRole('link', { name: 'Models', exact: true })).toHaveAttribute('href', 'https://huggingface.co/inclusionAI/LLaDA3.0-Live');
  await expect(page.locator('#film-search video')).toBeVisible();
  await page.getByRole('button', { name: 'Voice control', exact: true }).click();
  await expect(page.locator('#film-voice video')).toBeVisible();
  await page.getByRole('button', { name: 'Desktop agent', exact: true }).click();
  await expect(page.locator('#film-desktop video')).toBeVisible();
});

test('post comparisons expose the demo and both decoding modes', async ({ page }) => {
  await page.goto('/blog/code-world-model-2/');
  const video = page.locator('video');
  await expect(video).toHaveAttribute('src', /^https:\/\/www\.inclusion-ai\.org\/CodeWorldModel\/.+\.mp4$/);
  await expect(page.getByRole('link', { name: 'Watch on the project page' })).toBeVisible();
  await page.goto('/blog/ubtree/');
  await expect(page.getByRole('figure').first().getByRole('img')).toHaveAttribute('src', '/research/ubtree.webp');
  const average = page.getByRole('row', { name: /Average/ });
  await expect(average).toContainText('6.94×');
  await page.getByRole('radio', { name: /Sampling/ }).check();
  await expect(average).toContainText('5.84×');
  await expect(page.getByRole('table')).toHaveCount(1);
});

test('About connects each research area to a model and lists the open source projects', async ({ page }) => {
  await page.goto('/about/');
  const main = page.getByRole('main');
  for (const [name, slug] of [
    ['Language', 'llada-2-2'],
    ['Multimodal', 'llada-2-0-uni'],
    ['Image Generation', 'llada-image'],
    ['World Models', 'code-world-model-2'],
  ]) {
    await expect(main.getByRole('link', { name: new RegExp('^' + name) })).toHaveAttribute('href', '/models/' + slug + '/');
  }
  const projects = main.getByRole('region', { name: 'Open source' });
  await expect(projects.getByRole('listitem')).toHaveCount(10);
  await expect(projects.getByRole('link', { name: /UBTree/ })).toHaveAttribute('href', 'https://github.com/inclusionAI/ubtree');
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
    '.brand:visible, .desktop-nav a:visible, .content-card h2 a:visible, .compact .resource-link:visible',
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

test('archive headings identify the collection and report its visible entry count', async ({ page }) => {
  const archives = [
    ['/models/', 'Model releases'],
    ['/papers/', 'Papers & technical reports'],
    ['/blog/', 'Research updates'],
  ];
  for (const [path, title] of archives) {
    await page.goto(path);
    const heading = page.getByRole('main').getByRole('heading', { level: 1 });
    await expect(heading).toHaveText(title);
    await expect(heading).toBeInViewport();
    const cards = page.locator('.archive-list .content-card:visible');
    const count = await cards.count();
    await expect(page.locator('.archive-heading .entry-count')).toHaveText(
      `${count} ${count === 1 ? 'entry' : 'entries'}`,
    );
    await expect(cards.first()).toBeInViewport();
  }

  await page.goto('/about/');
  const heading = page.getByRole('heading', { level: 1, name: 'About LLaDA' });
  await expect(heading).toHaveClass(/visually-hidden/);
  await expect(page.locator('#overview p').first()).toBeInViewport();
  await expect(page.locator('#overview p').first()).toContainText(/diffusion/i);
});

test('paper archive exposes exactly the publications with InclusionAI participation', async ({ page }) => {
  await page.goto('/papers/');

  const cards = page.locator('[data-filter-card]');
  const expectedTitles = [
    'LLaDA-Image: Building Strong Image Generators with Fully Open Training Recipes',
    'LLaDA2.0: Scaling Up Diffusion Language Models to 100B',
    'LLaDA2.1: Speeding Up Text Diffusion via Token Editing',
    'LLaDA2.2: Enabling Agentic Diffusion Language Models via Levenshtein Editing',
    'LLaDA2.0-Uni: Unifying Multimodal Understanding and Generation with Diffusion Large Language Model',
    'LLaDA-MoE: A Sparse MoE Diffusion Language Model',
    'LLaDA MoE v2: Scaling Mixture-of-Experts Diffusion Language Models',
  ];
  await expect(cards).toHaveCount(expectedTitles.length);
  const titles = await cards.locator('h2').allTextContents();
  expect(titles.toSorted()).toEqual(expectedTitles.toSorted());
});

test('paper detail routes with InclusionAI participation are reachable', async ({ page }) => {
  for (const path of [
    '/papers/llada-image/',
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
    const citation = page.getByRole('region', { name: 'Citation' });
    await expect(citation.getByRole('button', { name: 'Copy BibTeX' })).toBeVisible();
    await citation.getByText('Cite this work').click();
    const citationType = path.includes('llada-2-2') ? 'techreport' : path.includes('llada-image') ? 'article' : 'misc';
    await expect(citation.getByRole('code')).toHaveText(new RegExp(`^@${citationType}\\{`));
    const model = path.replace('/papers/', '/models/').replace('/llada-moe/', '/llada-moe-7b-a1b/');
    await expect(page.getByRole('region', { name: 'Related' }).getByRole('link').first()).toHaveAttribute('href', model);
  }
});

test('LLaDA-Image links the release to the original paper and copies its citation', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (text: string) => sessionStorage.setItem('copied', text) },
    });
  });
  await page.goto('/models/llada-image/');
  await expect(page.locator('.content-meta time')).toHaveText('September 4, 2026');
  const resources = page.getByRole('navigation', { name: 'External resources' });
  await expect(resources.getByRole('link', { name: 'Models', exact: true }))
    .toHaveAttribute('href', 'https://huggingface.co/collections/inclusionAI/llada-image');
  await expect(resources.getByRole('link', { name: 'ModelScope', exact: true }))
    .toHaveAttribute('href', 'https://modelscope.cn/models/inclusionAI/LLaDA-Image');
  await expect(resources.getByRole('link', { name: 'Paper' })).toHaveAttribute('href', 'https://arxiv.org/abs/2609.03796');
  await page.getByRole('region', { name: 'Related' }).getByRole('link').first().click();
  await expect(page).toHaveURL(/\/papers\/llada-image\/?$/);
  await expect(page.locator('.content-meta time')).toHaveText('September 3, 2026');
  await page.getByRole('button', { name: 'Copy BibTeX' }).click();
  const copied = await page.evaluate(() => sessionStorage.getItem('copied'));
  expect(copied).toContain('@article{LLaDAImage,');
  expect(copied).toContain('arXiv:2609.03796');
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

test('model archive lists releases with InclusionAI participation', async ({ page }) => {
  await page.goto('/models/');

  const cards = page.locator('[data-filter-card]');
  const expectedTitles = [
    'LLaDA3.0-Live',
    'Code World Model 2.0 (Invoker-Render 1.0)',
    'UBTree',
    'LLaDA2.0',
    'LLaDA2.1',
    'LLaDA2.2',
    'LLaDA MoE v2',
    'LLaDA2.0-Uni',
    'LLaDA-MoE v1',
    'LLaDA-Image',
  ];
  await expect(cards).toHaveCount(expectedTitles.length);
  const titles = await cards.locator('h2').allTextContents();
  expect(titles.toSorted()).toEqual(expectedTitles.toSorted());
});

const checkpointsWithSavedTotals = {
  'code-world-model-2': ['inclusionAI/invoker-render-1.0'],
  ubtree: [
    'inclusionAI/Qwen3.8-27B-UBTree',
    'inclusionAI/Ling-3.0-tiny-UBTree',
    'inclusionAI/Ling-3.0-flash-UBTree',
  ],
  'llada-image': [
    'inclusionAI/LLaDA-Image',
    'inclusionAI/LLaDA-Image-FP8',
    'inclusionAI/LLaDA-Image-Turbo',
    'inclusionAI/LLaDA-Image-Turbo-FP8',
  ],
  'llada-moe-v2': [
    'GSAI-ML/LLaDA-MoE-v2-30B-A3B-Base',
    'GSAI-ML/LLaDA-MoE-v2-30B-A3B-Instruct',
  ],
  'llada-2-2': ['inclusionAI/LLaDA2.2-flash', 'inclusionAI/LLaDA2.2-mini'],
  'llada-2-0-uni': ['inclusionAI/LLaDA2.0-Uni', 'inclusionAI/LLaDA2.0-Uni-FP8'],
  'llada-2-1': ['inclusionAI/LLaDA2.1-mini', 'inclusionAI/LLaDA2.1-flash'],
  'llada-2-0': [
    'inclusionAI/LLaDA2.0-mini',
    'inclusionAI/LLaDA2.0-flash',
    'inclusionAI/LLaDA2.0-mini-CAP',
    'inclusionAI/LLaDA2.0-flash-CAP',
    'inclusionAI/LLaDA2.0-mini-preview',
    'inclusionAI/LLaDA2.0-flash-preview',
  ],
  'llada-moe-7b-a1b': [
    'inclusionAI/LLaDA-MoE-7B-A1B-Base',
    'inclusionAI/LLaDA-MoE-7B-A1B-Instruct',
    'inclusionAI/LLaDA-MoE-7B-A1B-Instruct-TD',
  ],
};

const modelCheckpoints = {
  ...checkpointsWithSavedTotals,
  'llada3-live': ['inclusionAI/LLaDA3.0-Live'],
};

const hfApi = 'https://huggingface.co/api/models**';

test('live download ranking is shared by the research index and model shortcuts', async ({ page, isMobile }) => {
  await page.route(hfApi, route => route.fulfill({
    json: [
      { id: 'inclusionAI/LLaDA2.2-mini', downloadsAllTime: 4000001 },
      { id: 'inclusionAI/LLaDA2.2-flash', downloadsAllTime: 1 },
      { id: 'inclusionAI/invoker-render-1.0', downloadsAllTime: 4000001 },
    ],
    headers: { 'access-control-allow-origin': '*' },
  }));
  await page.goto('/');
  await page.getByRole('radio', { name: 'Models' }).check();
  const rows = page.getByRole('region', { name: 'Research index' }).getByRole('listitem');
  await expect(rows.first()).toContainText('LLaDA2.2');
  await expect(rows.nth(1)).toContainText('Code World Model');
  if (!isMobile) {
    const nav = page.getByRole('navigation', { name: 'Primary navigation' });
    await nav.getByRole('link', { name: 'Models', exact: true }).hover();
    const shortcuts = nav.getByRole('list').last().getByRole('link');
    await expect(shortcuts).toHaveCount(3);
    await expect(shortcuts.first()).toHaveText('LLaDA2.2');
  }
  await page.goto('/models/');
  await expect(page.getByRole('main').getByRole('article').first().getByRole('heading')).toHaveText('LLaDA2.2');
});

test('model releases retain all-time totals and linked checkpoint counts when Hugging Face is offline', async ({ page }) => {
  await page.route(hfApi, route => route.abort());
  await page.goto('/models/');

  for (const [slug, ids] of Object.entries(checkpointsWithSavedTotals)) {
    const panel = page.locator(`.content-card:has(h2 a[href="/models/${slug}/"]) details.hf-downloads`);
    const total = panel.locator('[data-hf-total]');
    await expect(panel.locator('summary')).toContainText('Total HF downloads');
    await expect(panel.locator('[data-hf-compact]')).toBeVisible();
    await panel.locator('summary').click();
    await expect(total).toBeVisible();
    await expect(panel.locator('[data-hf-date]')).toHaveText(/^As of \w+ \d{1,2}, \d{4}$/);
    const counts = await panel.locator('[data-hf-count]').allTextContents();
    expect(counts).toHaveLength(ids.length);
    let sum = 0;
    for (const count of counts) {
      expect(count).toMatch(/^\d{1,3}(,\d{3})*$/);
      sum += Number(count.replaceAll(',', ''));
    }
    await expect(total).toHaveText(sum.toLocaleString('en-US'));
    for (const id of ids) {
      await expect(panel.locator(`li[data-hf-repo="${id}"] a`)).toHaveAttribute('href', `https://huggingface.co/${id}`);
    }
  }
});

test('download refresh uses only all-time counts, accepts zero and keeps saved totals for incomplete releases', async ({ page }) => {
  await page.route(hfApi, route => route.abort());
  await page.goto('/models/');
  const partial = page.locator('.hf-downloads:has([data-hf-repo="inclusionAI/LLaDA2.1-mini"])');
  await partial.locator('summary').click();
  await expect(partial.locator('[data-hf-total]')).toBeVisible();
  const savedTotal = await partial.locator('[data-hf-total]').innerText();
  const savedCounts = await partial.locator('[data-hf-count]').allTextContents();
  await page.unroute(hfApi);
  await page.route(hfApi, route => {
    const query = new URL(route.request().url()).searchParams;
    const json = query.get('author') === 'inclusionAI' && query.get('expand') === 'downloadsAllTime' ? [
      { id: 'inclusionAI/LLaDA2.2-flash', downloadsAllTime: 0 },
      { id: 'inclusionAI/LLaDA2.2-mini', downloadsAllTime: 1234567, downloads: 123 },
      { id: 'inclusionAI/LLaDA2.1-mini', downloadsAllTime: 99999 },
      { id: 'inclusionAI/LLaDA2.1-flash', downloads: 456 },
    ] : [];
    return route.fulfill({ json, headers: { 'access-control-allow-origin': '*' } });
  });
  await page.reload();

  const current = page.locator('.hf-downloads:has([data-hf-repo="inclusionAI/LLaDA2.2-flash"])');
  await expect(current.locator('[data-hf-compact]')).toHaveText('1.23M');
  await current.locator('summary').click();
  await partial.locator('summary').click();
  await expect(current.locator('[data-hf-total]')).toBeVisible();
  await expect(partial.locator('[data-hf-total]')).toBeVisible();
  await expect(current.locator('[data-hf-total]')).toHaveText('1,234,567');
  await expect(current.locator('[data-hf-count]')).toHaveText(['0', '1,234,567']);
  await expect(partial.locator('[data-hf-total]')).toHaveText(savedTotal);
  await expect(partial.locator('[data-hf-count]')).toHaveText(savedCounts);
});

test('model sort defaults to exact totals and keeps open weights when sorting by date', async ({ page }) => {
  await page.route(hfApi, route => route.abort());
  await page.goto('/models/');
  const cards = page.getByRole('main').getByRole('article');
  const titles = cards.getByRole('heading', { level: 2 });
  const initial = await titles.allTextContents();
  const sort = page.getByRole('combobox', { name: 'Sort model releases' });
  const llada = cards.filter({ has: page.getByRole('heading', { name: 'LLaDA2.1', exact: true }) });
  await expect(llada).not.toContainText('released');
  await expect(llada.getByRole('link', { name: 'Project' })).toHaveCount(0);
  await llada.getByText('Weights (2)').click();
  await expect(sort).toHaveValue('downloads');
  const totals = await cards.locator('[data-hf-total]').evaluateAll(nodes => nodes.map(n => Number(n.getAttribute('data-value'))));
  expect(totals).toEqual(totals.toSorted((a, b) => b - a));
  await sort.selectOption('date');
  const dates = await cards.locator('time').evaluateAll(nodes => nodes.map(n => Date.parse(n.getAttribute('datetime')!)));
  expect(dates).toEqual(dates.toSorted((a, b) => b - a));
  await expect(llada.getByRole('link', { name: 'LLaDA2.1-mini' })).toBeVisible();
  await sort.selectOption('downloads');
  await expect(titles).toHaveText(initial);
});

test('model detail routes with InclusionAI participation are reachable', async ({ page }) => {
  for (const slug of Object.keys(modelCheckpoints)) {
    const path = `/models/${slug}/`;
    const response = await page.goto(path);
    expect(response?.ok(), path).toBeTruthy();
    await expect(page.locator('main h1').first()).toBeVisible();
  }
});

test('model detail pages enumerate checkpoint releases', async ({ page }) => {
  for (const [slug, checkpoints] of Object.entries(modelCheckpoints)) {
    await page.goto(`/models/${slug}/`);
    await expect(page.locator('.prose').getByRole('heading', {
      name: 'Checkpoints',
      exact: true,
      level: 2,
    })).toBeVisible();
    const links = page.locator('.prose h2 + ul > li > a');
    await expect(links).toHaveCount(checkpoints.length);
    for (let index = 0; index < checkpoints.length; index += 1) {
      await expect(links.nth(index)).toHaveAttribute('href', `https://huggingface.co/${checkpoints[index]}`);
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

test('LLaDA-MoE v1 keeps its original URLs without size suffixes in labels', async ({ page }) => {
  await page.goto('/models/');
  const card = page.getByRole('article').filter({ has: page.getByRole('heading', { name: 'LLaDA-MoE v1' }) });
  await card.locator('summary').click();
  await expect(card).not.toContainText('7B-A1B');
  await page.goto('/models/llada-moe-7b-a1b/');
  await expect(page.locator('main h1')).toHaveText('LLaDA-MoE v1');
  await expect(page.getByRole('main')).not.toContainText('7B-A1B');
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

test('desktop navigation previews each section, supports the keyboard and opens real destinations', async ({ page, isMobile, browserName }) => {
  test.skip(isMobile, 'the touch menu uses direct section links');
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Primary navigation' });
  for (const name of ['Research', 'Models', 'Publications', 'Blog', 'About']) {
    const trigger = nav.locator('.nav-link', { hasText: name });
    await trigger.hover();
    const panel = nav.locator('.nav-panel:visible');
    await expect(panel).toHaveCount(1);
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await panel.getByRole('link').first().hover();
    await expect(panel).toBeVisible();
  }
  await page.locator('footer').hover();
  await expect(nav.locator('.nav-panel:visible')).toHaveCount(0);

  const blog = nav.getByRole('link', { name: 'Blog', exact: true });
  await blog.focus();
  await page.keyboard.press('ArrowDown');
  await expect(nav.getByRole('link', { name: 'Research updates' })).toBeFocused();
  // macOS WebKit uses Option+Tab to include links in keyboard navigation.
  const nextLink = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab';
  await page.keyboard.press(nextLink);
  const coverage = nav.getByRole('link', { name: 'Media coverage' });
  await expect(coverage).toBeFocused();
  await expect(coverage).toHaveAttribute('href', '/blog/media/');
  await page.keyboard.press('Escape');
  await expect(blog).toBeFocused();
  await expect(nav.locator('.nav-panel:visible')).toHaveCount(0);

  await blog.hover();
  await nav.getByRole('link', { name: 'UBTree', exact: true }).click();
  await expect(page.locator('main h1')).toHaveText('UBTree');
  await nav.getByRole('link', { name: 'Research', exact: true }).hover();
  await nav.getByRole('link', { name: 'Research index', exact: true }).click();
  await expect(page).toHaveURL(/\/#research-index$/);
  await expect(page.locator('#research-index')).toBeInViewport();
});
