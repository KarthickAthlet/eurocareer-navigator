# EuroCareer Navigator

Browse curated European job sources and career guides, and keep track of your applications. The tracker stores data in the current browser and supports JSON export and restore.

## Run locally

```sh
npm ci
npm run dev
```

## Release smoke check

Run `npm run typecheck`, `npm test` and `npm run build`. On the production deployment, use a fresh browser profile and sample data to check the following.

- Open the homepage, follow a career guide, and use the shared navigation to find the jobs page.
- Open a job source and use the save link to reach the tracker form. Add a sample role with a listing URL and a follow-up due today.
- Edit the role, change its status, and reload. Confirm the changed values persist and the due filter includes the role. Change the status to Closed and confirm the due filter excludes it.
- Export the applications with a filter active. Restore the file in a second fresh browser profile and check the sample data. Import the same file again and verify that it adds zero applications. Try an invalid file and confirm the tracker data stays intact.
- At phone width, use the keyboard to reach the skip link and tracker controls. Confirm that cancelling an edit returns focus to its Edit button and removing a role moves focus to Saved applications.
- Review the release PR's MergeDelta report for the homepage, jobs page, and tracker. Record scan duration, incomplete or unverified results, and findings that affected the release decision. Keep the check advisory during the pilot.

## Hosted release verification

Run `node scripts/smoke-hosted.mjs <site-url> <full-reviewed-commit-sha>` after deploying. It checks the deployed version marker, signed-out authentication routes, and live remote listings. If the marker differs, verify which commit Netlify published before testing the tracker.

On the linked EuroCareer Supabase project, check the migration list against the schema before applying anything. Versions already present in the schema must be reconciled with migration history first. Preview the pending changes with `supabase db push --linked --dry-run`.

Finish with a signed-in acceptance check on a fresh desktop and mobile session.

1. Open **Find Jobs → Browse recent remote jobs in Europe**. Filter by a role and open its Jobicy listing to reach the application instructions.
2. Use **Track this job** and verify the title, employer, region, and URL before saving. Add a follow-up date, mark the role Applied, and record a reply.
3. Reload the tracker, check the application activity, and verify the follow-up appears in Daily review when due.
4. Export the filtered CSV. Export a JSON backup and restore it in a fresh local browser profile. Confirm the saved location, dates, and activity survive. Repeat the import and check that it skips the duplicate.

The automated check and signed-in acceptance check are both required before declaring the hosted release verified.

## Optional account sign-in

Use a dedicated EuroCareer Supabase project. Copy `.env.example` to `.env.local` and fill in the project URL, publishable key, and the public origin of this deployment. Enable GitHub as an OAuth provider in Supabase, using the Supabase callback URI in the GitHub OAuth app. Add `<EuroCareer origin>/auth/callback` to the Supabase redirect allowlist.

Start the app at the configured origin and open `/account`. A signed-out visitor should land at `/sign-in`. Sign in with GitHub, refresh to check the session, then sign out and confirm `/account` requires sign-in again. The existing public pages can build and run without Auth settings.

Run `node scripts/smoke-auth.mjs http://localhost:3001 configured` against a deployment with Auth settings. Use `unconfigured` in a credential-free development build. The script covers public page access, the protected account redirect, and an OAuth callback without a code. Complete the browser sign-in, refresh, and sign-out steps above to verify the real GitHub flow.

## Local account data isolation check

Apply the files in `supabase/migrations` to a local Supabase project. Run the two-user isolation check as the local database administrator.

```sh
psql "$LOCAL_DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/account_data_isolation.sql
```

The test inserts two local test users, switches to the authenticated and anonymous database roles, and rolls back its rows. SQL migrations are the source of truth for database policies and constraints.

## Workspace backups and account sync

The browser backup page saves applications, captured descriptions, Gmail thread links and every browser tool in one file. Signed-in users can also save that workspace to their account and restore it in another browser. Apply `supabase/migrations/20261211060000_workspace_snapshots.sql` first, and run `supabase/tests/workspace_snapshots.sql` against a local database to check that each user sees only their own snapshot.

## Job feed worker

Apply the durable job ingestion migration before running the worker. Configure a Greenhouse board only after confirming listing reuse rights. Boards default to disabled.

Use a supported Node.js release at or above 22.18.0. Set `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_JOB_FEED_SECRET_KEY` in the worker environment. The secret must belong to the same project and stay in server-side configuration. Run `node scripts/run-job-feed.mjs` to process one due board. The runner exits cleanly when the queue is empty and reports when a failure has been requeued.

Run `node scripts/run-job-feed.mjs --watch` on your computer to work through every due board in the configured project's queue, then check again every five minutes. The worker keeps running in that terminal and uses the same lease and retry rules as the one-shot command. Stop with Ctrl+C.

Run `node --test lib/jobs/ingest-greenhouse.test.mjs lib/jobs/run-queued-board.test.mjs` to verify the worker with fixtures.

## Optional local career assistant

Use a locally installed Ollama model. Configure Ollama with [cloud features disabled](https://github.com/ollama/ollama/blob/main/docs/faq.mdx) using `OLLAMA_NO_CLOUD=1`, then set `EUROCAREER_OLLAMA_MODEL` to the name of an installed model and restart EuroCareer on localhost. The app sends model requests to the loopback Ollama service only. Leave the setting unset on production hosting.

The worker also supports approved global Lever, Ashby, Personio XML, and Workable job boards. Use a board token of `lever--<board-slug>`, `ashby--<board-slug>`, `personio--<board-slug>`, or `workable--<board-slug>` for new boards. Confirm the employer permits reuse before enabling any board. Test locally with fixtures first. The worker uses the existing lease and snapshot tables, and the tracker can open drafts from these listings.

### Local Google Calendar

For local development, enable the Calendar API in your Google Cloud project and configure a web OAuth client. Register the exact localhost origin from `EUROCAREER_APP_URL` followed by `/api/local-calendar` as its redirect URI. Put the client's ID and secret in your local environment as `EUROCAREER_GOOGLE_CLIENT_ID` and `EUROCAREER_GOOGLE_CLIENT_SECRET`. Start with `npm run dev`, connect from Application tracker, and explicitly add a saved interview date. A date creates an all-day event on your primary calendar without inviting anyone. Reconnect after token expiry or a server restart.

### Local Gmail reply tracking

Enable the Gmail API for the same local OAuth client, add `/api/local-gmail` as another allowed localhost redirect path, and add your test user to the consent screen. Connect Gmail separately from Calendar. Attach a Gmail API thread ID to a tracked application. While the tracker tab is visible it checks that linked thread every five minutes and records the newest incoming message after a sent message. Only message labels and timestamps are requested. Thread IDs stay in this browser, and the restricted Gmail metadata scope is disabled in production.

### Chrome job capture

In Chrome Extensions, turn on Developer mode and load `extensions/job-capture` as an unpacked extension. Enter your deployed HTTPS address, or `http://localhost:3001` when running locally; the extension remembers it. Open a job posting, click the extension and select **Open draft from this tab**. Review the captured details before saving. If a site does not expose a readable description, select the description text on the page before invoking capture. The extension reads the current tab only after you click, and captured descriptions stay in the browser. The whole-workspace backup on **Back up the whole browser workspace** includes them.

### Optional Gemini provider during local development

With `npm run dev` on localhost, set `EUROCAREER_GEMINI_MODEL` to an available Gemini model and `EUROCAREER_GEMINI_API_KEY` to your own server-side key. Ollama remains the default when configured. Select Google Gemini and approve sending the two text fields for each request. The provider may charge for usage. Production builds ignore these Gemini settings.

<!-- Temporary MergeDelta v1.13.0 scan verification -->
