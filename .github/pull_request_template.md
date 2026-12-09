## What changed
<!-- data, engine, UI, docs -->

## Data changes (delete if none)
- [ ] Every new claim has a specific locator I have seen
- [ ] Verification level states what I actually did (nothing above `unreviewed` without a batch file in `data/verification/`)
- [ ] No AI check is recorded as expert review
- [ ] Geometry: point/route/region where possible; no new modern country outline for visited/reliable knowledge
- [ ] Third-party material has a recorded licence
- [ ] `npm run data:validate` passes; new warnings are explained below

## Checks
- [ ] `npm test`
- [ ] `npm run build && npm run e2e` (UI changes)
- [ ] `npm run research:queue && npm run research:report` re-run if claims or sources changed
