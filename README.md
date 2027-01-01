# 라리마 아카이브 (Larimar Archive)

쌍둥이 기록관 **루리카와 루카(Rurikawa Luka · 瑠璃川ルカ)**와 **루리카와 루리(Rurikawa Ruri · 瑠璃川ルリ)**가 정리하는 **마비노기 모바일 · 로스트아크** 게임 정보 아카이브 블로그입니다.  
Astro 정적 사이트 기반으로 구축되었으며, GitHub Pages(`https://larimararchive.com`)로 자동 배포됩니다.

## 주요 기능
- **게임 · 카테고리별 전용 아카이브:** `/mabinogi-mobile/`, `/lostark/` 및 6대 구분(`공략·가이드` · `육성·효율` · `패치요약` · `이벤트·쿠폰` · `마감알림` · `체크리스트`) 지원
- **기록관 페르소나 UI:** 루카(마비노기 모바일)·루리(로스트아크) 프로필 아바타, 원클릭 공유 바, `<LarimarNote />` 핵심 요약 박스
- **SEO & 검색 최적화:** 사이트맵(`/sitemap-index.xml`), RSS(`/rss.xml`), IndexNow 자동 색인 통지, JSON-LD 구조화 데이터, 블로그용/X 공유용 이중 커버(`covers/` · `covers-og/`), 클라이언트 즉시 검색(`/search/`)
- **수익화 & 앱 출시 확장 준비:**
  - `src/config/site.ts`에서 Google AdSense / GA4 / 서치콘솔·서치어드바이저 메타태그 원클릭 활성화
  - `/privacy/` 개인정보처리방침 기본 제공
  - 추후 개인 도메인 연결 시 `public/CNAME`, `public/ads.txt`, `public/app-ads.txt` 추가 가능

## 로컬 실행 및 새 글 작성
```bash
npm install
npm run dev      # 로컬 개발 서버 실행
npm run build    # 정적 사이트 빌드 (dist/)

# 새 글 초안 생성
npm run new-post -- mabinogi-mobile patch-note-slug "글 제목"
npm run new-post -- lostark winter-event-slug "글 제목"
```

## 개인 도메인
- 주소: `https://larimararchive.com` (도메인과 DNS는 Cloudflare에서 관리)
- DNS: `@`와 `www` 모두 `larimar-archive.github.io`를 가리키는 CNAME이며, 프록시는 끈 상태(DNS only)로 둡니다.
- GitHub: Repository → Settings → Pages의 Custom domain에 등록되어 있습니다. Actions로 배포하므로 `public/CNAME` 파일은 필요 없습니다.
- 주소를 바꿀 때 고칠 파일: `astro.config.mjs`, `src/config/site.ts`, `public/robots.txt`, `src/pages/posts/[...slug].astro`, `.github/workflows/deploy.yml`
