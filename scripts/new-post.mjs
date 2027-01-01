import fs from 'node:fs';
import path from 'node:path';

// 사용법: node scripts/new-post.mjs <mabinogi-mobile|lostark> <slug> "<제목>"
const [, , game, slug, ...titleParts] = process.argv;

if (!game || !slug || !['mabinogi-mobile', 'lostark'].includes(game)) {
  console.error('사용법: npm run new-post -- <mabinogi-mobile|lostark> <slug> "<제목>"');
  process.exit(1);
}

const title = titleParts.join(' ') || '새 아카이브 기록';
const now = new Date();
const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
const today = kst.toISOString().slice(0, 10);
const pubTimestamp = `${kst.toISOString().slice(0, 19)}+09:00`;
const outDir = path.resolve('src/content/posts', game);
fs.mkdirSync(outDir, { recursive: true });

const filePath = path.join(outDir, `${today}-${slug}.md`);
if (fs.existsSync(filePath)) {
  console.error(`이미 파일이 존재합니다: ${filePath}`);
  process.exit(1);
}

const official =
  game === 'mabinogi-mobile'
    ? { name: '마비노기 모바일 공식 홈페이지', url: 'https://mabinogimobile.nexon.com' }
    : { name: '로스트아크 공식 홈페이지', url: 'https://lostark.game.onstove.com' };

const isRuri = game === 'lostark';
const archivist = isRuri ? 'ruri' : 'luka';
const note = isRuri
  ? '이번 업데이트에서 확인해야 할 변경점을 정리했습니다.'
  : '이번 업데이트에서 꼭 챙겨야 할 핵심 포인트를 루카가 정리했어요.';

const content = `---
title: "${title}"
description: "핵심 변경점과 체크리스트를 3분 만에 확인하세요."
pubDate: ${pubTimestamp}
game: ${game}
archivist: ${archivist}
postType: 패치요약
tags: ["업데이트", "패치요약"]
larimarNote: "${note}"
officialSourceName: "${official.name}"
officialSourceUrl: "${official.url}"
draft: true
---

## 1. 한눈에 보는 핵심 요약

- 포인트 1
- 포인트 2
- 포인트 3

## 2. 상세 변경점

| 항목 | 주요 내용 | 참고 |
| --- | --- | --- |
| 항목 A | 내용 정리 | - |

## 3. 오늘 접속하면 바로 할 체크리스트

- [ ] 체크 항목 1
- [ ] 체크 항목 2
`;

fs.writeFileSync(filePath, content, 'utf-8');
console.log(`초안 생성 완료: ${filePath}`);
