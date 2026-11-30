# 07 — Responsive & Accessibility Audit

**Method:** Static HTML/CSS inspection of Stitch exports + PNG dimension review.  
**Not performed:** Live browser resize lab, axe scans, screen-reader run-through (no running storefront).  
**Target viewports:** 1440 · 1280 · 768 · 390  
**Target standard:** WCAG 2.2 AA (design intent)

---

## 1. Responsive inventory

| Evidence | Finding |
|----------|---------|
| Most pages `web_standard` + `max-w-[1440px]` | Desktop-first |
| Tailwind `sm/md/lg/xl` usage | Partial responsiveness coded in markup |
| Dedicated mobile export | **Only** AI Assistant (`mobile_tab`) |
| PNG widths | Mostly 213–889px crops @ 1600h — **unreliable** for 1440 validation |
| Wider PNGs | Login/Register ~1600; floating AI 1440; AI studio ~1007 |

### Viewport risk matrix

| Viewport | Risk | Notes |
|----------|------|-------|
| **1440** | Medium | Matches design canvas; verify header XL nav doesn’t wrap |
| **1280** | Medium | `xl:flex` nav may hide earlier — ensure hamburger exists (not clearly exported on homepage) |
| **768** | High | Filter-heavy pages (Catalogy, AI Search, Category) likely need drawer; pattern incomplete |
| **390** | High | Only AI mobile fully designed; commerce pages rely on utility classes — **unverified** |

### Specific responsive issues (from markup)

| Issue | Priority |
|-------|----------|
| No dedicated mobile homepage/PDP/cart exports | P1 |
| Fixed header heights (`h-20` + utility bar) — content `pt-28` may collide on small screens | P1 |
| Pill search in header may crush icon actions at tablet | P1 |
| Comparison tables historically horizontal-scroll — export needs overflow strategy | P1 |
| Checkout form density at 390 | P0 |
| Mobile AI safe-area classes present — good pattern to reuse | — |
| `user-scalable=no` on mobile AI viewport meta | **P1 a11y** — avoid in production |

---

## 2. Touch targets & interaction

| Check | Observation | Priority |
|-------|-------------|----------|
| Icon-only header controls | Often 24px icons; some wrappers ~44px on mobile AI | P1 — enforce ≥24×24 CSS px absolute min; prefer 44×44 |
| Dense filter chips / PLP buttons | Catalogy 83 buttons — crowding risk | P1 |
| Hero slider dots | Small hit areas | P2 |

---

## 3. Typography & legibility

| Check | Observation | Priority |
|-------|-------------|----------|
| `label-sm` 11px | Below comfortable mobile body; OK for meta if contrast passes | P2 |
| Playfair large headlines | Likely fine on desktop; test Bangla fallback metrics | P1 |
| Price display 20px bold | Good | — |
| No Bangla font declared | Risk of inconsistent glyphs | P1 |

---

## 4. Contrast (token-level — unverified measured)

| Pair | Concern | Priority |
|------|---------|----------|
| Muted text `#484555` / `#797587` on `#FAF9F6` | Likely OK for large; verify small labels | P1 — measure |
| Inverse utility bar text | Generally high contrast | — |
| Primary fixed chips `#E5DEFF` text `#3E05C3`/`#451AC9` | Likely OK | P2 measure |
| Orange badge text on `#FD761A` | Verify `on-secondary` white | P1 |
| Error `#BA1A1A` on white | Likely AA for text | P2 |

**Success green `#16835D`** almost unused — in-stock / success states may lack designed color.

---

## 5. Semantics, keyboard, SR

| Signal across 28 HTML | Count / note |
|-----------------------|--------------|
| `aria-*` attributes | 131 |
| `aria-label` / `<label>` | 256 combined matches |
| `alt` / `data-alt` | 341 — many images use **`data-alt` + CSS background**, not `<img alt>` → **SR gap (P0)** |
| `role=` | **0** |
| `focus:` Tailwind classes | 182 — some focus rings exist |
| Visible focus on all controls | **Unverified** |
| Skip link | Not observed as standard pattern | P1 |
| Keyboard order for floating AI | Unverified | P1 |
| Form errors associated via `aria-describedby` | Not systematically present | P0 |

### Landmark / structure

- Pages use `<header>`, `<main>`, often footer-like blocks — generally positive.  
- Icon-only Material Symbols text nodes may be announced oddly without `aria-hidden` on decorative icons — mixed.

---

## 6. Forms & errors

| Area | Design coverage | Priority |
|------|-----------------|----------|
| Checkout / Contact / Auth fields | Present | — |
| Inline validation / error messaging UI | Sparse / unverified | P0 |
| Disabled / loading button states | Not systematically designed | P1 |
| Consent checkbox copy | Present on Contact | — |

---

## 7. Overflow / horizontal scroll risks

- Comparison page  
- Brand A–Z toolbar  
- Header clusters at 768  
- Tables in policy/blog if any wide content  

Priority: **P1** — require `overflow-x` strategy in blueprint.

---

## 8. WCAG 2.2 AA design targets (checklist for Phase 01+)

| Criterion theme | Design status |
|-----------------|---------------|
| 1.1.1 Non-text content | Fail risk (`data-alt` backgrounds) |
| 1.4.3 Contrast | Needs measurement after token mapping |
| 1.4.4 Resize / 1.4.10 Reflow | Mobile commerce unverified; avoid `user-scalable=no` |
| 2.1.1 Keyboard | Unverified |
| 2.4.7 Focus Visible | Partial `focus:` classes |
| 2.5.8 Target Size (min) | Risk on dense icon UIs |
| 3.3.1 / 3.3.3 Error identification/suggestion | Missing designs |
| 4.1.2 Name Role Value | Decorative icons / custom controls need naming |

---

## 9. Recommendations (implementation — not done yet)

1. Define breakpoints: 390 / 768 / 1280 / 1440 explicitly.  
2. Build mobile nav drawer for commerce shell.  
3. Replace background-image heroes with `<img>` or CSS that preserves accessible names.  
4. Remove `user-scalable=no`.  
5. Add empty/error/focus/skeleton specs to design system.  
6. Measure contrast after approved palette mapping.
