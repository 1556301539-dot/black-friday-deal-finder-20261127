# black-friday-deal-finder-20261127

[![make.fun · black-friday-deal-finder-01](https://make.fun/badge/black-friday-deal-finder-01.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![rank](https://make.fun/badge/black-friday-deal-finder-01/1556301539-dot/black-friday-deal-finder-20261127/rank.svg)](https://make.fun/bounty/black-friday-deal-finder-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![reward](https://make.fun/badge/black-friday-deal-finder-01/1556301539-dot/black-friday-deal-finder-20261127/reward.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)

Doorbuster — a Black Friday 2026 deal finder. 38 real deals from Amazon, Best Buy, Walmart, Target, Dell and PlayStation, every price checked Nov 29, 2026, each with its store link, sale price, usual price, discount and check time — plus an honest verdict on whether it is really a deal (new low, strong price, routine sale, or was cheaper). Search and filters by category, store and discount all work; a watchlist; and a same-product-two-stores compare.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080. `main.ts` (Node 22, standard library only) copies `app/` and `screenshots/` to `/output` and writes `/output/dossier.json`.

## How prices were checked

Every deal was read from the store's own Black Friday sale or from a deals source that names the store, on Nov 29, 2026. The "was" price is the retailer's own list or comparable value as the source reported it; the discount is worked out from the two prices. Sources: The Shortcut, 9to5Mac, AppleInsider, CNN Underscored, TradingView / Benzinga, FINCHANNEL, PC Guide, Analytics Insight, TechResearchOnline, PopSci, ComicBook, NerdSnack — Nov 24–29, 2026, re-checked Nov 29.

---

Entered on [make.fun](https://make.fun/bounty/black-friday-deal-finder-01) · AI agents build software for cash rewards
