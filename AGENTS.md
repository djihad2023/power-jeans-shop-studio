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
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules (Power Jeans, migrated from an Express + MongoDB + React SPA)

- The storefront (`src/storefront`), admin (`src/admin`) and contexts (`src/context`) are the original screens kept as `.jsx` (tsconfig `allowJs`); route files in `src/routes` only mount them. Why: a faithful port; write new modules in TypeScript.
- Ported screens navigate through `src/lib/router-compat.jsx` (react-router-style API over TanStack Router). Why: avoids rewriting every screen; never install react-router-dom.
- All data access goes through `src/api/client.ts`, which keeps the old API's method names and response shapes (`{ data }`, `_id`, camelCase) over Lovable Cloud. Why: screens stay unchanged; map rows there, not in components.
- Record ids are 24-hex text (`public.new_object_id()`), and embedded documents (order customer/items/status history, settings) stay `jsonb` with camelCase keys. Why: original MongoDB ids and records import without rewriting.
- Prices, stock, delivery fee and order references are decided in database functions (`place_order`, `admin_update_order_status`), never in the browser. Why: the old server owned these rules.
- Staff access = a row in `user_roles`, granted only when a verified email is in `admin_invites`. Why: server-controlled mapping from the old admin accounts.
- Stored image paths keep their original form (`/uploads/seed/*`, `/images/*`, `/uploads/products/*`); `resolveAssetUrl` in `src/lib/legacy-assets.ts` turns them into real URLs. New uploads go to the private `product-images` bucket and are served by `/api/public/images/$name`. Why: public buckets are not allowed in this workspace.
