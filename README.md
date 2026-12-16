# Roadie

A tour manager for bands, built on Salesforce: custom objects for tours, venues, shows and expenses, Apex for the
money and the booking rules, and Lightning web components for the tour board. It is a Salesforce DX project for the
free Developer Edition.

**See it in the browser:** https://lukascs.github.io/roadie/ (GitHub Pages, published from `site/` by the workflow
once the repository is pushed; not published yet).

The page runs Roadie's real Lightning web components, compiled with open-source LWC. Salesforce is not involved
there: the Apex controller and trigger are replaced by a JavaScript copy of the same logic
(`site-src/standin/`), which is checked against the same test cases as the Apex tests. The data are invented
bands and venues. **The page is not a recording of a Salesforce org**; a recording in a Developer Edition org has
not been made yet (see "Not run yet").

![Tour board](shots/roadie-1-tour-board.png)

## What it does

- **Tour board** (`roadieBoard`): every tour on the left; the selected tour's ticket revenue, the band's payout,
  expenses, net, sell-through, shows and days off on the right, with each show's deal and a status picker.
- **Settlement math** (`RoadieSettlement`): ticket revenue = price × tickets sold; the band is paid the larger of
  the guarantee and the door split of the revenue ("versus deal"), rounded half-up to cents.
- **Booking rules** (`ShowTrigger` → `ShowTriggerHandler`): a show must fall inside the tour dates, a tour cannot
  have two live shows on one date (cancelled shows do not count), and tickets sold cannot pass the venue
  capacity. The trigger also stores each show's payout.
- **Add a show** (`roadieShowForm`): calls `TourController.createShow`, shows the trigger's message when a rule
  refuses it, and refreshes the totals when it is saved.
- **Nightly status job** (`TourStatusUpdater`, batch and schedulable): Confirmed tours become On Tour on their first
  day and Finished after their last day.
- **Security**: classes run `with sharing`, queries use `WITH USER_MODE`, DML runs `as user`, and the
  `Roadie_Manager` permission set grants the objects, fields, tabs, app and controller class.

## Why it proves the skill

It covers the parts of a Salesforce developer's job that a reviewer looks for: a data model with a master-detail
relationship and a validation rule, a bulk-safe trigger with a handler class, a batch/schedulable job,
`@AuraEnabled` controller methods with clear error messages, Lightning web components that call Apex imperatively,
Jest tests for the components, and Apex tests for every class. The settlement numbers are worked out by hand once
(`force-app/main/default/staticresources/RoadieCases.json`) and both the Apex tests and the JavaScript stand-in
are tested against that same file, so the page and the org compute the same money.

## Run it

```sh
npm ci
pip install -r requirements.txt && python -m playwright install chromium
python tools/see_it_run.py        # all checks below, exit code 0 = everything passed
python tools/see_it_run.py --no-browser   # without Chromium
python tools/prove.py             # every number in this README against a fresh run
```

`see_it_run.py` runs: an Apex parse of every class and trigger, the sf CLI's conversion of the source to
deployable metadata, the Jest tests, the stand-in tests, a rebuild of `site/app.js` (which must be byte-identical
to the committed file), and then the page in Chromium: it opens Salt and Static Tour and checks the tiles against
the hand-worked numbers, tries a double booking and a date after the tour (both refused with the trigger's
message), adds a show and checks the new totals, tries to bring back a cancelled show on a taken date, changes a
status, checks that Winter Coast Run is shown over budget, and that the add-show form starts fresh on another tour.

## Measured

All run on 16 December 2026 in a Linux container.

| What | Result | Command |
|---|---|---|
| Apex files that parse (11 classes, 1 trigger) | 12 Apex files, 0 errors | `node tools/check_apex.mjs` |
| Apex test methods written | 21 Apex test methods in 5 test classes; each of the 5 non-test classes is used by a test class | `node tools/check_apex.mjs` |
| Source converted to deployable metadata | 50 metadata files, 10 metadata types in `package.xml` | `npx sf project convert source --output-dir <tmp>` |
| Jest tests of the components | 14 Jest tests passed of 14 | `npx sfdx-lwc-jest --skipApiVersionCheck` |
| Stand-in against the shared Apex test cases | 5 stand-in tests passed | `node --test site-src/standin/standin.test.mjs` |
| All checks, with Chromium | 21 of 21 | `python tools/see_it_run.py` |

Demo tour Salt and Static Tour (invented data in `site-src/standin/seed.mjs`), as shown on the page and checked
by `see_it_run.py` against numbers worked out by hand: ticket revenue $78,223.75, band's payout $68,039.44,
expenses $15,150.50, net $52,888.94, sell-through 78.6%, 5 shows (plus one cancelled), 5 days off in a 10-day tour.
Winter Coast Run is shown over budget by $600.00.

## Tested versions

Node 22.23.5, npm 10.9.9, Salesforce CLI (`@salesforce/cli`) 2.161.16, Salesforce API version 62.0,
`@salesforce/sfdx-lwc-jest` 8.0.2 (Jest 29.7.0), LWC 9.3.11 (`lwc`, `@lwc/rollup-plugin`), Rollup 4.71.1,
Prettier 3.10.3 with `prettier-plugin-apex` 3.0.0, Python 3.13.18 and 3.12.3, Playwright 1.66.0 with
Chromium 160.0.8195.19.

## Not run yet

- **Apex tests and code coverage.** They need a Salesforce org and have not been run, so the 75 % coverage target
  is not measured yet. The parse check above shows the code is valid Apex syntax; it does not compile it against an
  org's schema.
- **Deploy to a Developer Edition org** and **a recording of the app running there.** Steps for the first run:
  ```sh
  sf org login web --alias roadie-dev
  sf project deploy start --target-org roadie-dev
  sf org assign permset --name Roadie_Manager --target-org roadie-dev
  sf apex run test --target-org roadie-dev --code-coverage --result-format human --wait 10
  ```
  Then open the Roadie app, and to start the nightly job run this in Anonymous Apex:
  `System.schedule('Roadie tour status', '0 0 3 * * ?', new TourStatusUpdater());`
- **GitHub Actions and Pages.** The repository has not been pushed, so the workflow has not run. The pinned action
  SHAs were copied from the other projects in this set and not looked up again.

## Layout

```
force-app/main/default/   objects, classes (Apex + tests), triggers, lwc, staticresources, tabs, applications,
                          permissionsets
site-src/                 entry point, Rollup config, the JavaScript stand-in for Apex and its tests
site/                     the static page (index.html, page.css, app.js built by Rollup)
tools/                    see_it_run.py, prove.py, shots.py, check_apex.mjs
shots/                    1280x800 screenshots of the page
```

## License

MIT
