# NexusERP Theme

Edit the files in `src/`, then run `npm run build` (or `node build.mjs`). No dependencies.
The HTML pages load the generated files in `assets/` - never edit those by hand.

```
src/css/
  base/        tokens (CSS variables), reset, background, motion, responsive helpers
  layout/      mobile-header, sidebar, main column, bottom-nav
  components/  buttons, cards, table, data-table, datepicker, notifications, ...
  pages/       one file per page/feature (calendar, invoices, suppliers, ...)
  entries/     bundle definitions: app.css (all pages), landing, auth, error
src/js/
  manifest.json   load order of the bundle (datepicker must come before its users)
  core/           shell: sidebar, nav sync, theme toggle, dropdowns
  components/     tabs, form-widgets, async-select, data-table, datepicker
  features/       calendar, sales-orders, sales-order-create, inventory
assets/
  css/   generated bundles          js/app.js  generated bundle
  js/pages/   page-specific scripts (loaded directly by their page, no build)
  vendor/     third-party (tailwind.min.js)
```

CSS rule: import order in `src/css/entries/app.css` is the cascade order - add new files, don't reorder.
