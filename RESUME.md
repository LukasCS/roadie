Roadie - tour manager for bands on Salesforce, with Apex booking rules and a Lightning tour board | Salesforce DX, Apex, Lightning Web Components, Jest

- Built a Salesforce DX app with 4 custom objects, a bulk-safe show trigger (no double bookings, no dates outside the tour, no overselling), versus-deal settlement math and a nightly batch job; 12 Apex files that parse cleanly and convert to 50 deployable metadata files.
- Wrote 21 Apex test methods and 14 Jest tests for 3 Lightning web components, with the hand-worked settlement figures kept in one shared file that both the Apex tests and the browser demo are tested against.
- Compiled the real components with open-source LWC into a static page and covered the project with 21 automated checks, including the page in Chromium, a double booking refused with the trigger's message and totals that update when a show is added.

Skills it proves: Salesforce data modelling, Apex (triggers, handler classes, batch and schedulable jobs, @AuraEnabled controllers, USER_MODE security), Apex testing, Lightning Web Components, Jest, Salesforce CLI and DX source format, permission sets, Playwright, GitHub Actions and Pages.
