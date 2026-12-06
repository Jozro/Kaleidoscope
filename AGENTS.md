<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Application architecture
- Keep the existing social presentation components; FeedView connects them to Cloud so auth and moderation do not redesign the feed.
- The public home and /auth show email/password access; the client-only _authenticated layout owns /feed, /admin, /verification and /moderation because SSR cannot read browser auth sessions.
- Every social RPC uses requireSupabaseAuth and active-account checks; moderator RPCs verify user_roles and approved status before importing the privileged client.
- Roles live only in user_roles; signup stores the requested profile type but every new account starts pending. Initial admin assignment is an explicit privileged action for a confirmed account.
- account_status owns verification and blocking for RLS; rejected, suspended and blocked accounts also lose Auth access, and failed Auth updates roll status back.
- Community photos use the private student-media bucket, validated server-side and downloaded as revocable object URLs; never use public photo links.
- Auth transitions are subscribed once at the root; sign-out cancels queries and clears protected cache before clearing the session.
- Store feed data in Cloud only; mockSocialData is legacy demo/test data and formatting helpers, not the live feed source.
- Feed and user-list paging use URL search state and scoped Query keys to preserve navigation and avoid cross-account cached data.
- RLS helper SECURITY DEFINER functions are intentionally authenticated-only, read-only, fixed-search-path checks to avoid recursive policies; no anonymous access.

- Public brand strings live in app-brand.ts; keep internal institutional associations untouched and never render them.
- ThemeProvider at the root uses the existing auth subscription, owner-only user_preferences for cross-device persistence, and a theme-only cookie for signed-out continuity; themes never control permissions.
- Theme resolution defaults to colorful only without a valid preference; preserve explicit light/dark selections and legacy theme cookies, and isolate all three palettes with semantic CSS tokens.
- Role corrections use role-management.server.ts and the caller-authenticated correct_user_role transaction; only active admins may change others, with optimistic role checks, profile validation and atomic append-only audit. Teachers retain moderation but cannot grant roles or approve administrative accounts.
