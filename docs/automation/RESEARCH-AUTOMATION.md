# Research automation · read-only source operations

## What works where

| Capability | Runtime and status |
|---|---|
| Provider checks and source provenance | Existing public Worker status API; each response is independent. |
| Operational digest, attention queue and JSON export | Available in Data Health, under **Research automation**; uses the same returned status rows as the provider cards. |
| Optional auto-check | Every 15 minutes **only while the Data Health tab is visible**, opt-in per visit. No background promise and no additional upstream collection. |
| Daily scheduled status report | Import `assets/finance-health-n8n.json` into the owner's own n8n instance. The workflow is inactive until published/activated by its owner. |
| Optional AI drafting | Disabled by default. Requires an independently approved OpenAI account, model and n8n secret credential. No AI call is made by the browser or the default workflow. |
| Existing gateway scheduler | Unchanged Cloudflare Cron, every 30 minutes in repository configuration. Deployment and runtime availability remain independent. |

The browser summary is deterministic, not AI-generated. The n8n report separately records **reported** provider states, not validated real-time freshness. A health endpoint response is not proof that upstream data is fresh. Missing, partial and stale responses are surfaced explicitly. Neither report contains position, balance, private journal, watchlist, user identity, credentials, or raw headlines. There are no broker, order-entry, email, WhatsApp or external publication nodes.

## n8n activation (owner-controlled)

1. Download the workflow from the Data Health panel or repository asset `assets/finance-health-n8n.json`.
2. Import into your own supported n8n workspace and check the four fixed public GET endpoints. For isolated staging, replace the fixed gateway host with the existing staging Worker host. Do not add admin credentials to these requests.
3. Keep **Optional AI draft** disabled; click **Run manually**, inspect **Public status report**, and verify coverage, status and failure outputs.
4. If a daily run is needed, publish/activate the workflow. It uses 07:00 Asia/Kolkata; change the workflow timezone/hour for another region. The output is retained in the n8n execution history, not uploaded to the OS or sent to people. Set your instance's execution retention policy.
5. Optional AI: confirm model access and expected API charges first. Configure an n8n **Header Auth** credential using `Authorization` as name and the Bearer key as value; never paste the key into the workflow, public app, or GitHub. In the disabled node replace `YOUR_APPROVED_MODEL` with the selected available model, choose that credential, enable the node, then manually verify the response. OpenAI's Responses API receives only the normalized public status report. Model output is a draft, not financial advice or an authoritative status. Disabling the node restores the cost-free deterministic path. If OpenAI fails, the earlier deterministic output remains accessible. Enabling the node in a published workflow also runs it on the daily schedule.

References: [n8n schedule trigger](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.scheduletrigger/), [n8n HTTP Request](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.httprequest/), [OpenAI Responses](https://platform.openai.com/docs/api-reference/responses/create).

## Automation boundaries

Do not connect broker execution or interpret source outages as trading opportunities. Do not send private account data or unlicensed market content into AI. Additional delivery/storage connectors and paid AI activation require independent owner configuration, review and end-to-end testing. There is no n8n runtime deployed by this change.
