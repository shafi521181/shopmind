# Checkpoint M4 — AI Tools

## Endpoint

`POST /api/v1/staff/catalog/products/{id}/ai-suggest` body `{ kind: description|seo }`

## Behavior

| Condition | Result |
| --- | --- |
| Provider openai without key/enabled | `available: false` + reason |
| Sandbox (default) | Deterministic draft from name/brand/category/summary |
| Success | Stores draft fields, `ai_content_status=pending_review`, audit event |

Human review required before treating AI copy as publish-ready. Does not call unsupported APIs or invent OpenAI responses.
