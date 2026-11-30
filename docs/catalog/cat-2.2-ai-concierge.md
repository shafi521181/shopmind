# CAT-2.2 AI Concierge

This was an in-process call to `ShoppingAssistantService::chat` on `shopmind_cat22`. It was not the suggestions endpoint and it was not a browser chat. No paid model was called.

One imported product, slug `cat22-interrupt-1`, was published through the existing publication path. The next imported name, `CAT22 Interrupt 2`, stayed a draft. The queue was drained so the published product could be indexed. Search ranking and embeddings were not changed.

| Query | Result |
| --- | --- |
| `CAT22 Interrupt 1` | product_count 1, includes the published name, does not include the draft |
| `CAT22 শার্ট` | includes the published name |

The assistant message `structured.provider_mode` was `sandbox`. `live_model_called` was no. The top-level chat return does not carry `provider_mode`; it was read from the stored assistant message.

Unpublished products were not returned in these two turns. This does not certify every concierge path or a live provider.
