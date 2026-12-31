# ModLogs

A standalone Roblox moderator-message generator that uses predictable templates instead of AI or an API key.

## Workspace upgrade

Before deploying, follow [the Supabase migration and recovery guide](WORKSPACE-MIGRATION.md). Signed-in workspaces use user_workspaces with private artwork in modlogs-art.

## Run it

Open `index.html` directly in a browser, or serve this folder with any static server.

## Input format

Type the username, punishment, and reason in one line:

```text
user123 w1 fail rp
user123 kick fail rp
user123 ban fail rp
```

Supported punishment words include `w1`, `w2`, `w3`, `warn`, `warning`, `vw`, `verbal warning`, `kick`, `ban`, `mute`, `unmute`, and `remind`. The reason is everything after the punishment. Common reasons such as `fail rp`, `rdm`, `exploiting`, `harassment`, `spam`, and `trolling` are formatted automatically.

The app also understands the older format `warn 1 randomuser_123 RDM`.

## History

Generated messages are saved locally for guests and synchronized for signed-in users and kept in the History tab in the sidebar. The History tab keeps up to 500 entries, groups them by day, includes a day filter, and has a Delete button for each message. Entries older than 30 days are automatically removed when the app opens or a new message is generated. Clearing history for a signed-in group also synchronizes that change.

The generator also shows today’s warning, kick, and ban totals for the active group. These counters are calculated from today’s messages and reset automatically when the date changes.

Use the workspace selector in the sidebar to switch groups. Settings lets you add groups, rename the active group, and change the profile display name and role. Each group stores a separate history.

New visitors see a Home screen with centered **Start ModLogs** and **Create account** buttons. The account button opens the email/password form in the separate Account tab. No login is required to use the generator. The workspace card opens Settings when clicked, while the dropdown inside it switches groups directly.

Account creation and sign-in are also available from the separate Account tab in the sidebar; profile and workspace controls remain in Settings.

Returning to Home or clicking **Start ModLogs** again never clears history; group history remains stored in the browser.

Settings includes a Developer panel locked with the existing passcode. It contains submitted bug reports, diagnostics, parser preview, group statistics, local-storage details, a debug log, and the current app view. You can also export/import a workspace backup or reset the demo data. The bug report submission form remains available outside the locked panel. Shared reports remain protected by Supabase account permissions.

For testing account cleanup, the Developer panel includes a shortcut to the Supabase user manager. Open it, find the test email, and choose Delete user. The website does not contain a Supabase `service_role` key, so account deletion stays protected inside the Supabase dashboard.

The top-left workspace breadcrumb has been removed. Use the sun/moon button in the top bar to switch between dark and light mode; the preference is local for guests and synced for accounts.

The top bar also includes a shift timer. Start a shift to count active time up to two hours, use Start break and Stop break to pause and resume the timer, and use Stop shift to finish. The current shift is saved in this browser so it can continue after a refresh.

Email accounts are prepared through Supabase. Add your Supabase project URL and public anon key to `supabase-config.js`, keep Email enabled under Supabase Authentication → Providers, and publish the site over HTTP/HTTPS. Users can create accounts, sign in, and sign out from the Account tab. Never put a Supabase `service_role` key in the browser.

## Bug reports

The Settings form submits bug reports to Supabase from signed-in users and visitors. Reports from every device appear in a card inside the locked Developer panel when signed in with the developer account. That account can delete individual reports. Database row policies restrict reading and deletion to the developer account. If Supabase is unavailable, a report is saved only in that browser.

For a fresh Supabase project, run `supabase-bug-reports.sql` in the SQL Editor. For a project with the earlier signed-in-only reports table, run `supabase-bug-reports-anon-migration.sql` once. Replace the developer user ID in the read and delete policies if the developer account changes.
