# AI-1D session security

## Ownership

Guest sessions are created without a user id and are addressed by the unguessable session token. Customer sessions store the authenticated user id. A later request with another customer’s token returns `ai_session_forbidden`. That case is covered by `AiAdminReadinessTest` on sqlite. Account switching and logout in two real browsers were not executed in this checkpoint because no customer password was available to type, and none was created or printed.

Idle expiry remains 180 minutes in `shopmind.ai.limits.session_idle`. Invalid or expired tokens are rejected by the existing session resolver. Continuation uses the same token. The concierge stores that token in `localStorage` under `shopmind.ai.concierge.v1` together with an owner marker and the visible transcript.

## Logout

The storefront already drops the concierge token when the signed-in owner logs out, from the AI-1B/AI-1C client tests. This checkpoint did not repeat that click-path in a browser. Browser customer login and logout are **not tested** here. The automated ownership rejection is the evidence that one customer token cannot read another customer’s session.

## Staff access

Staff with `ai.view` can list sessions. The API no longer returns a usable bearer token, shopping context, or email. Transcript text is still returned to that permission because the inspect drawer displays it. Guests receive 401 on the staff routes. Conversation content is not copied into the dashboard KPIs.

## Browser observation

The open concierge on `http://127.0.0.1:3000` restored an older local transcript and then sent one new guest message. The server session for that new turn had two messages. The long older transcript is local storage from earlier checkpoints, not proof that those turns share the new server session.
