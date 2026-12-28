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

## Arquitetura

- The phone app (`expo/`) reads and writes only through operations under `src/routes/api/public/`, and sales are written only by the `register_sale` database function, with money in integer cents, because prices and costs must come from the server.
- The app has no sign-in, because the owner asked for it to open without passwords or codes: every operation sets `public: true`, nobody is identified, and everyone sees costs and profit. Every table stays closed to the public keys, so routes use the service-role client from `src/lib/access.ts`.
- No operation erases the whole restaurant or spends money, because anyone on the internet can call the API.
- The web pages in `src/routes/` call server functions in `src/lib/store.functions.ts`, and those and the phone operations both run the queries in `src/lib/store.server.ts` with the input rules in `src/lib/store-schemas.ts`, because the web and the phone must show and save the same data the same way.
