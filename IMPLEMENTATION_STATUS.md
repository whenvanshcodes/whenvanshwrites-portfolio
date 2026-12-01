# VanshPortfolio 5.0 implementation status

Last reviewed: 28 November 2026  
Branch: `portfolio-immersive-v4`  
Reviewed source baseline: `b497fb1f3193de042f091dd7d4355da4e36e60a8`; audit changes are committed on this branch

This is a source and test audit, not a claim that the live site has been visually verified. “Implemented” means relevant code is present. “Tested” is reserved for behavior exercised by a recorded check. Deployment and live verification require an accessible Vercel deployment for this exact commit.

## Release status

- Local production build: **Passed** after the audit batch.
- TypeScript: **Passed** after the audit batch.
- Existing test suite: **17 test files passed; 1 worker integration test skipped** because `dist/server/index.js` is not produced by the standard Next build.
- Repository-wide ESLint: **Failing** on pre-existing issues across unrelated routes, APIs and test files; not a clean release gate.
- Desktop/mobile visual verification: **Not verified** in a real browser in this audit.
- Vercel deployment for this commit: **Pending / not verified**. The GitHub Vercel status was pending; the connected Vercel team scope returned 403.
- Public domain: **Not verified against this commit**.

## Phase checklist

| Phase | Current status | Evidence and remaining work |
|---|---|---|
| 0. Audit and stabilization | In progress | Branch and base commit confirmed; package scripts, routes and current test suite inspected; local build/typecheck passed; 17 tests passed. Full visual/runtime, Supabase and admin regression audit still needed. |
| 1. Driving system | In progress | Rapier and lightweight driving implementations and tests exist. Rapier/fallback steering, recovery and road tests pass; the complete acceptance matrix (tight turns, parking, collisions, reset, multitouch) is not yet verified. |
| 2. Traffic and living roads | In progress | Traffic, pedestrians and traffic tests are present. Full multi-vehicle lane graph, signals, rerouting and stuck-traffic acceptance are not verified. |
| 3. Garage and driving modes | In progress | Four selectable 3D player vehicle silhouettes/colors are present in source; visual selection and mobile use still need browser verification. GPS route tests pass; parking, race modes and controls need full end-to-end checks. |
| 4. Living 3D environment | In progress | Day/night and a weather toggle exist. Weather depth and environment animations are incomplete or unverified. |
| 5. Buildings and interiors | In progress | Destination buildings and generated interiors exist. The reported house-closing issue needs an explicit regression test. |
| 6. Railway, drone and walking | Not started / unverified | No evidence in this audit that these transportation modes are implemented. |
| 7. Three-route landing | Implemented in source; visual verification pending | Professional, village and VB OS routes/portals exist. The professional work module now loads on route selection instead of being statically loaded with the entrance. Responsive visual behavior has not been checked in a live browser. |
| 8. Professional studio | In progress | Hero, project cases, skills and career content exist. Career/education are visible instead of hidden in closed accordions; six featured projects render by default. Complete editorial and responsive review remains. |
| 9. VB OS | In progress | Application windows, controls and meaningful application content exist. Workspace home now includes featured work; desktop/mobile interaction and persistence need browser checks. |
| 10. Digital lab | Implemented in source; acceptance pending | Multiple interactive experiments exist; verify each control and synthetic-data labeling. |
| 11. Ask VB | In progress / unverified | Assistant interface exists in source; public-answer scope, safety and meaningful operation need review. |
| 12. Visitor engagement | In progress | Guestbook/visitor features exist; moderation, rate limits and privacy need audit. |
| 13. Sound design | In progress | Browser audio controls and generated audio exist; sound is optional. Verify mute/start behavior and mobile browsers. |
| 14. Writing platform | Implemented in source; SEO tests pending | Directory, individual pages and RSS route exist. Validate XML escaping, content type, canonical metadata and draft exclusion. |
| 15. Photography | Implemented in source; visual checks pending | Gallery and individual collection routes exist. Verify metadata, captions and responsive imagery. |
| 16. SEO and discoverability | In progress | Sitemap, robots, metadata and feed routes exist. Search Console ownership/indexing and external crawler behavior are not verified. |
| 17. Admin control centre | Implemented in source; regression pending | Admin route and content APIs exist. Owner permissions and public/private visibility must be regression-tested before release. |
| 18. Design system | In progress | Shared blue/green/porcelain/obsidian styling exists; duplicated styles and route inconsistencies remain to be audited visually. |
| 19. Performance | In progress | Lazy/visibility-aware 3D and quality settings exist. No measured mobile performance or Core Web Vitals results are available. |
| 20. Accessibility/security | In progress | Reduced motion, focus states and server routes exist. Keyboard, contrast, WebGL failure, API validation and upload security require full audit. |
| 21. Route structure | Implemented in source | Main routes are present in the production build. Verify every route and metadata output. |
| 22. Testing and deployment | In progress | Local build and 17 test files pass. The OpenNext worker test, browser matrix, branch preview Ready state and live verification remain blocked/pending. |

## Next release batch

1. Verify house-entry persistence and car selection in a real browser; add regression coverage for the reported failures.
2. Run the full existing test suite and fix failures in touched behavior.
3. Complete the driving acceptance matrix before expanding traffic or transport features.
4. Inspect landing, professional, village, VB OS, Lab and writing at desktop and mobile sizes.
5. Recheck the branch's Vercel deployment and update this file only with observed status.

## Changes in the 28 November audit batch

- Fixed desktop/mobile map fitting to account for the configured zoom so the full map remains within the viewport.
- Lazy-loaded the professional-work module until visitors choose the professional route; added a loading/error state for direct `/work` entry.
- Updated stale test fixtures/assertions to reflect current browser globals, route copy and featured-project ordering/count.
