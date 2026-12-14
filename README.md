# LLaDA Research Website

An English-first research index for the LLaDA series model family by the AGI Research center team from Inclusion-AI. The site released models, papers, and technical blog posts from MDX and deploys as a static GitHub Pages site.

## Local development

Requires Node.js 22 or newer.

```bash
npm install
npm run dev
```

The development server starts at `http://localhost:4321`.

Useful commands:

```bash
npm run check            # Astro and TypeScript diagnostics
npm run test:run         # Unit tests
npm run build            # Production build
npm run test:e2e         # Chromium, mobile WebKit, and desktop WebKit
npm run test:lighthouse  # Performance, accessibility, and SEO budgets
```

Install the browser runtimes once before the first end-to-end test:

```bash
npx playwright install chromium webkit
```

## Publishing content

Add MDX files to one of these directories:

```text
src/content/models/
src/content/papers/
src/content/blog/
```

Every entry requires a title, date, summary, tags, and publication flags. For example:

```mdx
---
title: "Inside LLaDA 2.x"
date: 2026-08-19
summary: "A concise description used on index pages and in search metadata."
tags: ["diffusion", "language"]
featured: false
draft: true
category: "Research"
readingTime: "6 min read"
links:
  project: "https://github.com/inclusionAI/LLaDA2.X"
---

Write the article in Markdown or MDX here.
```

Collection-specific fields:

- Models require `family` and `modality`; they may include `status` and `license`.
- Papers may include `venue`, `citation`, and paper/code/model links.
- Blog posts require a `category`: `Release`, `Research`, `Engineering`, or `Perspective`.

Publishing behavior:

- `draft: true` excludes an entry from production pages, RSS, Sitemap, and related content.
- `featured: true` places an entry in the homepage recommendation area.
- If several published entries are featured, the newest wins and the build emits a warning.
- If no entry is featured, the newest published entry is recommended automatically.
- Missing optional links are not rendered.

Run `npm run check` before committing. A push to `main` runs tests and publishes a successful build through GitHub Actions.

## GitHub Pages

The repository currently targets the project URL:

```text
https://inclusionai.github.io/LLaDA-Research/
```

The build reads `GITHUB_REPOSITORY` and automatically changes to `/` when the repository is moved to `ant-llada/ant-llada.github.io`.

In GitHub, open **Settings → Pages** and set **Source** to **GitHub Actions**. The workflow in `.github/workflows/deploy.yml` uploads `dist/` only after the unit tests and production build succeed.

For a custom domain, configure the domain in Pages settings and set `SITE_URL` and `BASE_PATH=/` in the build environment.

## Opensource Repositories by the Team
|Repo-Name & Link  |Short Description | 
|:------------------------|:---------------------------|
| [LLaDA2.X](https://github.com/inclusionAI/LLaDA2.X) | main github repo for LLaDA 2.x series |
| [dFactory](https://github.com/inclusionAI/dFactory) | training (both pre/post-training) framework for LLaDA series |
| [dInfer](https://github.com/inclusionAI/dInfer) | inference framework for LLaDA-MoE v1 & v2 |
| [LLaDA2.0-Uni](https://github.com/inclusionAI/LLaDA2.0-Uni) | main github repo for LLaDA 2.0-Uni |
| [UBTree](https://github.com/inclusionAI/ubtree) | repo for our dLLM based speculative decoding algorithm UBTree|
| [LLaDA-Image](https://github.com/inclusionAI/LLaDA-Image) |main github repo for LLaDA-Image|
| [TwinFlow](https://github.com/inclusionAI/TwinFlow) | repo for few-step distillation in DiT based image generator|
| [IDM](https://github.com/inclusionAI/IDM) | repo for few-step distillation in LLaDA-Image|
| [LLaDA-UI](https://github.com/inclusionAI/LLaDA-UI) | repo for LLaDA based UI-Agent|

## Model Collections by the Team
| Model Collection & Link  | Short Description | 
|:------------------------|:---------------------------|
| [LLaDA-MoE](https://huggingface.co/collections/inclusionAI/llada) | collection models for LLaDA-MoE v1 & v2 series | 
| [LLaDA2.0](https://huggingface.co/collections/inclusionAI/llada20) | collection models for LLaDA2.0 & LLaDA2.0-Uni | 
| [LLaDA2.1](https://huggingface.co/collections/inclusionAI/llada21) | collection models for LLaDA2.1 | 
| [LLaDA2.2](https://huggingface.co/collections/inclusionAI/llada22) | collection models for LLaDA2.2 | 
| [UBTree](https://huggingface.co/collections/inclusionAI/ubtree) | collection of UBTree series spec-decoding models | 
| [LLaDA-Image](https://huggingface.co/collections/inclusionAI/llada-image) | collection of LLaDA-Image DiT models | 
| [TwinFlow](https://huggingface.co/collections/inclusionAI/twinflow) | collection of TwinFlow few-step DiT models | 

## License

Apache-2.0. See [LICENSE](LICENSE).
