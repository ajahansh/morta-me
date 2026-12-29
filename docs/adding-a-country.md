# Adding a country

Country and language are separate. Every country is written in Dutch, French, English and German, at `/<country>/<language>/<slug>/`. Never let one decide the other: a Dutch speaker can read about any country.

Belgium (`src/countries/be/`, `data/be/`) is the example to copy. Below, `xx` is the new country.

## Files

| File | What it holds |
|---|---|
| `src/countries/xx/rules.js` | Rates and fees as plain data, each with a source and the date it applies from, and the functions that use them. |
| `src/countries/xx/costs.js` | `useCosts(price, loan, { rate, years, adminFee })`: the country's own inputs and sums. |
| `src/countries/xx/CostInputs.vue` | Shows those inputs. |
| `src/countries/xx/texts.js` | Calculator texts per language. They are added to `src/i18n.js` and may replace a text there. |
| `src/countries/xx/guides.js` | The guides per language. Take amounts from `rules.js`, so they cannot differ from the calculator. |
| `src/countries/xx/pages.js` | Slug, title and description of each page per language. `calculator`, `news` and `contact` are required, plus one page per guide. |
| `src/countries/xx/index.js` | Puts it all together (see below). |
| `data/xx/*.json` | `sources.json` and `announcements.json` are written by hand. The weekly check writes `news.json`, `checks.json` and `rule-texts.json`; start those as in `data/be/`, but empty. |
| `test/xx.test.js` | Known results from an official calculator or an anonymous bank offer, to the cent. |

Files that the tests read (`rules`, `texts`, `guides`, `pages`) need `.js` in their imports. They cannot import `.vue` or `.json` files.

In `sources.json`, a rule on a page that also holds advertising or examples can have `only`: a pattern, so that the weekly check compares only the sentences that match.

## What `index.js` exports

- `checkedOn`: the day a person last checked the rules.
- `start`: the first values (`price`, `loan`, `years`, `rate`, `adminFee`, `sellingCosts`).
- `monthlyRate(annualRate, rounding)`: the monthly rate as a fraction. Belgium uses the equivalent rate; many countries use the yearly rate divided by 12.
- `askRounding`: `true` shows the choice between two ways to round. It then needs the text `roundingHint`. If the choice only changes the monthly rate, set `roundsPayment: false` and replace the texts `rounding`, `exact` and `rounded`, as Luxembourg does.
- `askRepayment`: `true` lets the visitor choose between an annuity and a linear loan, as in the Netherlands. It then needs the texts `repayment`, `annuity`, `linear`, `annuityHint`, `linearHint` and `lastPayment`.
- `maxLoanShare`: the end of the loan slider, as a share of the price. The default is 1.
- `maxYears`: the end of the slider for the duration. The default is 30.
- `earlyRepaymentFee({ balance, monthlyRate, annualRate, years })`: the fee in euros when the loan is repaid after `years`.
- `useCosts(price, loan, { rate, years, adminFee })`: gets computed numbers and returns `reactive({ tax, fees, … })`. The calculator reads `tax` and `fees` (all deeds, without the bank's admin fee), and `dueOnSale(years)` if the country has it: euros to pay back when the home is sold after `years`, such as a tax credit, or a negative amount that the owner gets back. A country where interest lowers the income tax can add `taxRelief({ table, adminFee })`, which returns `{ perYear, once }` in euros, or null when there is no relief. It then needs the texts `netMonthly` and `reliefHint`. A country where banks ask for insurance on the loan can add `insurance`, in euros per month, with the text `withInsurance`. A country that taxes the profit on a sale can add `priceBeforeTax(needed, years, sellingCosts)`, which returns the sale price that leaves `needed` after that tax. The rest is for `CostInputs.vue`.
- `useLoan(loan, rate)`: for a country where the rate is fixed for only a part of the loan, as in Germany. It returns `reactive({ table, years, fixedYears, balance, laterPayment, … })`: the repayment table (see `fixedPeriodTable` in `src/mortgage.js`), the years until it is repaid, and the debt and new payment after the fixed period. It then needs the component `LoanInputs`, which replaces the slider for the duration, and the texts `afterFixed` and `repaidInFixed`. `useCosts`, `CostInputs` and `earlyRepaymentFee` also get this `plan`.
- `CostInputs`: gets `costs`, `t` and `lang`. Put its `<slot />` where the selling costs belong.
- `texts`, `guides` and `news`, as in `be/index.js`.

## Steps

1. Add the files. In `src/countries/index.js`, add `pages` and `load` to the country and keep `live: false`.
2. `VITE_PREVIEW=1 npm run dev` shows the country. The live site does not. The weekly check already follows its sources, and `npm test` already checks its texts.
3. When the numbers are right, set `live: true`. With a second live country, `/` becomes a page where visitors choose a country and a language, and `/be/en/` keeps the Belgian calculator.

If the law of a country needs something that is not listed here, extend the calculator for every country. Do not test for a country's name in shared files.
