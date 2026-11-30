# CAT-1 publishing workflow

Existing states are `draft`, `published`, and `archived`. There is no fourth unpublished value. Leaving the public catalog is a transition to `draft` or `archived`.

| From | Allowed |
| --- | --- |
| draft | published, archived |
| published | draft, archived |
| archived | draft |

Publishing sets `published_at` if it is empty and requires an active SKU. Returning to draft clears `published_at`. Archiving keeps `published_at` for history, and `scopePublished` still hides it because status is not `published`.

A future `published_at` would also be hidden. No scheduler was added.

The isolated test walked draft, published, draft, published, archived, and confirmed public 404 for draft and archived. The shared saree is `published` and is the only public row (`meta.total` 1).
