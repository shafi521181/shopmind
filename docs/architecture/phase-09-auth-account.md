# Phase 09 — Auth, Account & Wishlist

**Date:** 2026-11-16  
**Stitch sources:** `11. Login.html`, `11 Register.html`, `12. My Accounts.html`, `14. Wishlist & Saved Items.html`

## Security rules

- No plaintext passwords; fixture registry uses salted SHA-256 hashes
- Opaque `sessionId` in **sessionStorage** only (not JWT/access tokens in localStorage)
- Account pages set `robots: noindex`
- Orders filtered by signed-in email ownership
- Mobile OTP / social login / loyalty / collections gated by capability flags (off by default)
- Production must use Laravel Sanctum httpOnly cookies + server RBAC

## Routes

| Route | Access |
|-------|--------|
| `/login` `/register` `/forgot-password` `/reset-password` | Public |
| `/account/**` | Protected (`RequireAuth`) |
| `/wishlist` | Public guest + signed-in sync |

## Manual QA

1. Register → account dashboard  
2. Logout → protected redirect to `/login?next=`  
3. Guest wishlist → register → items sync without dupes  
4. Wishlist move to bag / compare / OOS handling  
5. Addresses + notification consent for recently viewed  
6. Confirm social/OTP UI not implied when flags are false  

## Verification (2026-11-16)

- `npm run typecheck` — pass  
- `npm run test` — 37 tests pass  
- `npm run lint` — pass  
- `npm run build` — pass (auth + account + wishlist routes)
