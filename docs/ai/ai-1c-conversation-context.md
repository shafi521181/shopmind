# AI-1C conversation context

Session shopping context is stored on `ai_sessions.context.shopping` for the same session only.

A follow-up keeps the previous query, budget, category, brand, color, and size when the new utterance is only preference words. Example:

1. "Show me shirts under ৳3,000" stores the shirt query and the 300,000 minor-unit budget.
2. "Only black ones." keeps that query and budget and sets color to black.
3. "Do you have size M?" keeps the query, budget, and color, and sets size to M.

A new product phrase replaces the stored query. Color and size are not carried onto that new search.

History sent to a model is the existing context window (`AI_MAX_CONTEXT_MESSAGES`, default 12). The system instruction is added on the server and is not taken from the customer message.

Guest and customer tokens stay bound to the session owner. Another customer receives `ai_session_forbidden`. Staff do not inherit a customer session. The assistant does not read orders or infer a location.

Bangla, English, and mixed messages use the same path. The model is told the session locale and asked to answer in the customer's language. Catalog filters still come from the existing lexicon, not from the model.
