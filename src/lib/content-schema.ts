import { z } from 'astro/zod';

export const resourceLinksSchema = z.object({
  project: z.url().optional(),
  paper: z.url().optional(),
  pdf: z.url().optional(),
  code: z.url().optional(),
  model: z.url().optional(),
  modelscope: z.url().optional(),
}).default({});

export const commonSchema = z.object({
  title: z.string().min(1),
  shortTitle: z.string().min(1).optional(),
  projectId: z.string().min(1).optional(),
  date: z.coerce.date(),
  updatedDate: z.coerce.date().optional(),
  summary: z.string().min(1),
  tags: z.array(z.string()),
  cover: z.string().optional(),
  featured: z.boolean().default(false),
  draft: z.boolean(),
  authors: z.array(z.string()).default([]),
});

const participantsSchema = z.array(z.string().min(1)).min(1).refine(
  (participants) => participants.includes('InclusionAI'),
  { message: 'Research entries must include InclusionAI participation.' },
);

export const modelSchema = commonSchema.extend({
  participants: participantsSchema,
  publisher: z.never().optional(),
  family: z.string(),
  modality: z.string(),
  checkpoints: z.array(z.string().regex(/^[\w.-]+\/[\w.-]+$/))
    .refine(ids => new Set(ids).size === ids.length, 'Duplicate Hugging Face checkpoint')
    .default([]),
  status: z.enum(['released', 'preview', 'archived']).default('released'),
  license: z.string().optional(),
  links: resourceLinksSchema,
});

export const paperSchema = commonSchema.extend({
  participants: participantsSchema,
  publisher: z.never().optional(),
  venue: z.string().optional(),
  citation: z.string().optional(),
  links: resourceLinksSchema,
});

export const blogSchema = commonSchema.extend({
  category: z.enum(['Release', 'Research', 'Engineering', 'Perspective']),
  readingTime: z.string().optional(),
  links: resourceLinksSchema,
});
