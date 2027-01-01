# Hayat Planner 2027

Run `npm ci` and `npm run build` from this directory with Node 22.12+ or 24. Publish dist/index.html, dist/manifest.webmanifest and the two dist/icon-*.png files at the Pages root. The bundle already includes the compiled React app, fonts and Supabase client.

App.jsx controls navigation, day selection, dashboard, scores and panel layout. Horizon.jsx draws the Rampur skyline. The original editors and reports still use classic scripts in planner.js. Keep the site origin, mizan27 storage, mizan-session auth key and database contract stable. The browser client uses a public Supabase key. Never include server credentials or personal exports here.

Before deployment, test in a separate browser profile. Record steps, verify the health field, change dates and reload. Check both calendars, settings, adding and deleting an income entry, theme switching and all five tabs. Test authenticated sync with two isolated test sessions before changing the sync contract.
