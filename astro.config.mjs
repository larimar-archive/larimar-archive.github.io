import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import remarkCjkFriendly from 'remark-cjk-friendly';

const CATEGORY_SLUG_BY_TYPE = {
  '공략·가이드': 'guides',
  '육성·효율': 'growth',
  '패치요약': 'patch',
  '이벤트·쿠폰': 'events',
  '마감알림': 'deadline',
  '체크리스트': 'checklist',
};

function buildLastmodMap() {
  const postsRoot = path.resolve('./src/content/posts');
  const lastmodByPath = new Map();
  let siteLatest = null;

  const updateMax = (key, isoDate) => {
    const prev = lastmodByPath.get(key);
    if (!prev || isoDate > prev) {
      lastmodByPath.set(key, isoDate);
    }
  };

  if (fs.existsSync(postsRoot)) {
    for (const game of fs.readdirSync(postsRoot)) {
      const gameDir = path.join(postsRoot, game);
      if (!fs.statSync(gameDir).isDirectory()) continue;

      for (const file of fs.readdirSync(gameDir)) {
        if (!file.endsWith('.md') && !file.endsWith('.mdx')) continue;
        const raw = fs.readFileSync(path.join(gameDir, file), 'utf-8');
        const fmMatch = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
        if (!fmMatch) continue;
        const fm = fmMatch[1];

        if (/^draft:\s*true\s*$/m.test(fm)) continue;

        const updatedMatch = fm.match(/^updatedDate:\s*["']?([^\r\n"']+)["']?/m);
        const pubMatch = fm.match(/^pubDate:\s*["']?([^\r\n"']+)["']?/m);
        const rawDate = (updatedMatch?.[1] ?? pubMatch?.[1] ?? '').trim();
        const parsed = rawDate ? new Date(rawDate) : null;
        if (!parsed || Number.isNaN(parsed.valueOf())) continue;

        const iso = parsed.toISOString();
        const slug = file.replace(/\.(md|mdx)$/, '');
        const postPath = `/posts/${game}/${slug}/`;
        lastmodByPath.set(postPath, iso);

        updateMax(`/${game}/`, iso);
        if (!siteLatest || iso > siteLatest) {
          siteLatest = iso;
        }

        const typeMatch = fm.match(/^postType:\s*["']?([^\r\n"']+)["']?/m);
        const postType = typeMatch?.[1]?.trim();
        const catSlug = postType ? CATEGORY_SLUG_BY_TYPE[postType] : undefined;
        if (catSlug) {
          updateMax(`/${game}/${catSlug}/`, iso);
        }
      }
    }
  }

  const fallbackIso = siteLatest ?? new Date().toISOString();
  lastmodByPath.set('/', fallbackIso);
  return { lastmodByPath, fallbackIso };
}

const { lastmodByPath, fallbackIso } = buildLastmodMap();

export default defineConfig({
  site: 'https://larimararchive.com',
  integrations: [
    mdx(),
    sitemap({
      filter: (page) => !page.endsWith('/search/'),
      serialize(item) {
        try {
          const pathname = new URL(item.url).pathname;
          item.lastmod = lastmodByPath.get(pathname) ?? fallbackIso;
        } catch {
          item.lastmod = fallbackIso;
        }
        return item;
      },
    }),
  ],
  markdown: {
    // '**저스트 가드()**로'처럼 괄호·따옴표 뒤에 한글이 붙어도 굵은 글씨로 처리
    remarkPlugins: [remarkCjkFriendly],
    shikiConfig: {
      theme: 'github-dark',
    },
  },
});
