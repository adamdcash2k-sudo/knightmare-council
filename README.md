# Knightmare Council Boardroom

Holographic executive council dashboard for Knightmare Productions, built on
Adam's boardroom art (Dec 24, 2026): Umbrix, Chief of Staff, sits solid and
violet at center; Vassago, Paimon, Dantalion, Belial, Bune and Marbas flank
him as red holograms. Hover a seat for the holographic name/role plate, click
to zoom into that executive's report, Back returns to the full table.

Interface follows Adam's dashboard mockup (`assets/dashboard-reference.webp`):
Council in Session top left, Revenue Scorecard top right, executive report
right with ruling queue (Approve / Edit / Kill, saved on-device), seat
navigation bottom, filing schedule strip.

Deep link to a seat: `?seat=belial` (vassago, paimon, dantalion, umbrix,
belial, bune, marbas).

Static site — no build step. Open `index.html` or serve the folder.

## GitHub Pages
Settings → Pages → Source: Deploy from a branch → `main` / `/ (root)`.
Live URL: https://adamdcash2k-sudo.github.io/knightmare-council/

## Updating reports
Edit `data.js` (mandates, agents, headlines, plans, ruling queue) and push.
Friday Council filings update headlines and ruling queues.
Hero art: `assets/boardroom-hero.webp` (seat zones are mapped to it in `app.js`).

Gates: no sends/spend/publishing without Adam's approval. After Dark readiness
only until Meagan's explicit yes.
