# Optional atlas analytics

On the official GitHub Pages site, open **Menu → Privacy** (☰ → Soukromí) to review the notice, enable analytics or withdraw consent. The atlas and shared links work without a choice. All visitors, including those who used the previous release, start with analytics off until they opt in. The browser remembers either choice for 180 days. Do Not Track and Global Privacy Control take precedence over a prior grant.

## Reading GoatCounter

Only the fixed atlas path counts as a page view. The following event names appear separately in GoatCounter. Each category is counted once per loaded page, except successful clipboard copies. People who decline, ignore the question, use privacy signals or block the endpoint are absent from these statistics.

| Event | Interpretation |
| --- | --- |
| period-bce, period-1-499, period-500-1499, period-1500-1799, period-1800-1899, period-1900-1999, period-2000-plus | A selected date after 800 ms without another date input. Timelapse playback is excluded. |
| role-commoner, role-merchant, role-traveller, role-official, role-scholar | A chosen observer role. |
| continent-* | The virtual observer’s continent, determined locally from the land mask and atlas regions. Water and ambiguous matches are omitted. |
| use-globe, use-compare, use-worldview, use-gallery, use-journey | A feature opened from the interface. |
| link-copied | A successful copy of a share link. This cannot tell whether another person received it. |

An explicitly chosen example contributes to the same categories. Defaults and state restored from a shared URL generate no selection events. Counts measure use among consenting visitors. Adding event counts across categories will double-count people.

## Maintenance

Keep GoatCounter’s individual pageview collection disabled. The deployment uses the public account code in `.env.production`. No API token is needed. The client omits credentials, referrers, URL parameters, hashes and map coordinates. GoatCounter still processes network metadata as described in the in-app notice. For a material change in scope update the two notices and version the consent key before release.

After a production build, run `node tests/e2e/privacy.mjs` to exercise the production origin against intercepted local files and a blocked analytics endpoint. The test never sends requests to the live service.
