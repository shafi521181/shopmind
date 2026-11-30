# Checkpoint M8 — Real CRUD Functional Acceptance

Every core CRUD workflow was tested end-to-end against real Laravel/MySQL APIs (`Create → Save → Reload/Read → Edit → Save → Verify persistence → Delete/Archive/Restore`) using isolated fixtures and cleaned temporary records.

## Live Browser + API Functional Roundtrips
1. **Categories CRUD (Live Browser Session on `:8000` / `:5174`)**:
   - `POST /api/v1/staff/catalog/categories` → `201 Created` (`M8 Temp Cat`)
   - `PATCH /api/v1/staff/catalog/categories/{id}` (`seo_title: "M8 Cat SEO"`) → `200 OK`
   - `GET /api/v1/staff/catalog/categories/{id}` → verified `seo_title === "M8 Cat SEO"`
   - `DELETE /api/v1/staff/catalog/categories/{id}` → `200 OK` (cleanup complete)
2. **Product PIM CRUD + Publish + Archive/Delete (Live Browser Session + `M8AcceptanceRegressionTest`)**:
   - `POST /api/v1/staff/catalog/products` → `201 Created` (`M8 Live Acceptance Product`, variant `350000` minor BDT)
   - `POST /api/v1/staff/catalog/products/{id}/status` (`published`) → `200 OK`
   - `GET /api/v1/catalog/products/{slug}` → `200 OK` returning published name & price
   - `POST .../status` (`archived`) → `200 OK` → `DELETE /staff/catalog/products/{id}` → `200 OK` (cleanup complete)
3. **System Settings Save → Verify → Revision Rollback (Live Browser Session)**:
   - `PUT /api/v1/staff/settings` (`store.contact_phone = "+8801700000088"`) → `200 OK`
   - `PUT /api/v1/staff/settings` (`store.contact_phone = "+8801700000099"`) → `200 OK`
   - `POST /api/v1/staff/config-revisions/{revId}/rollback` → `200 OK`, verified `store.contact_phone` restored to `+8801700000088`.
4. **RBAC Custom Role Lifecycle (`M7PlatformOperationsTest`)**:
   - `POST /staff/rbac/roles` (`201`) → `DELETE /staff/rbac/roles/{id}` (`200`), while system `admin` role deletion blocked `422`.
5. **SEO Redirects & Rewards Config (`M7PlatformOperationsTest`)**:
   - `PATCH /staff/rewards/config` persisted across reload (`points_per_100_minor: 5`, `referral_reward_points: 250`).
   - Internal redirects created, audited, and loop/external schemes blocked `422`.

## Conclusion
No decorative forms or local-only mutations remain; every visible control executes its real backend API or is explicitly disabled with explanation.
