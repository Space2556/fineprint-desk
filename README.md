# FinePrint Desk

Contract, subscription, and travel trap inspector plus formal dispute notice kit, built as a two agent Open Agentic Website (`fineprint_desk`) linked across origins to **Rights Atlas** (`https://rights-atlas-oaw.vercel.app/rights_atlas`).

## Why It Matters
Everyday consumers regularly lose money to airline voucher pushes, hidden auto renewals, surprise fee hikes, and withheld tenancy deposits. FinePrint Desk works 100% in the browser with zero server LLM costs, lets visitors bring their own AI key (such as Mozilla Otari or OpenRouter), verifies statutory rules on an independent peer agent site (**Rights Atlas**) only after explicit visitor consent, and seals a formal SHA-256 dispute packet only after explicit human confirmation.

## Linked Site
1. **Partner Network:** `https://rights-atlas-oaw.vercel.app/rights_atlas` (Rights Atlas, independent Vercel origin)
2. **Privacy Boundary:** Personal names, emails, and addresses are never sent to Rights Atlas. Only concise statutory queries and flight parameters cross the origin boundary after visitor consent.
3. **Consent Policy:** `peer_policy.mode` is `"closed"` with `allowed_peers: ["https://rights-atlas-oaw.vercel.app"]`.

## Network Architecture (2 Agents)
1. **`desk_front` (Front Agent):** Owns clause inspection, case switching, notice drafting (`write` / `read`), and delegates cross origin statutory lookup to Rights Atlas and final sealing to `dispute_finalizer`.
2. **`dispute_finalizer` (Specialist Agent):** Isolated specialist holding `website_get_workspace_state` and the `irreversible` `website_finalize_dispute_packet` action so irreversible packet locking stays separated from the front agent and always opens the human confirmation dialog (`DIALOGS` in `site.js`).

## Public Bridge Action
FinePrint Desk also shares `list_clause_red_flags` (`read`, `callerOrigins: ["*"]`) via `bridge/bridge-actions.js` so other Open Agentic Websites can query its public red-flag pattern catalog.

## Run Locally
```bash
node path/to/agentic-web/skills/agentify-website/scripts/serve_site.mjs . --port 8080
```
To test with your own LLM API key, expand AI model settings, paste a key, test the sample queries, then click Delete setup and close the tab when done. Messages and page data read by the assistant are sent to the LLM provider you select.

## Disclaimer
FinePrint Desk provides general public statutory information and drafting support only, not formal legal representation or legal advice.
