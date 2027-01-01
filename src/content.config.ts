import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const posts = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    game: z.enum(['mabinogi-mobile', 'lostark']),
    postType: z.enum(['패치요약', '공략·가이드', '육성·효율', '이벤트·쿠폰', '마감알림', '체크리스트']),
    archivist: z.enum(['luka', 'ruri']).optional(),
    tags: z.array(z.string()).default([]),
    heroImage: z.string().optional(),
    heroAlt: z.string().optional(),
    larimarNote: z.string().optional(),
    officialSourceName: z.string().optional(),
    officialSourceUrl: z.string().url().optional(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { posts };
