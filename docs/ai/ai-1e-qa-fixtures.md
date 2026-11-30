# AI-1E QA fixtures

No fixture was inserted into MySQL `shopmind ai`. There was no approval to publish or to add rows to the shared development database.

Executable coverage is `tests/Feature/Api/V1/Ai/Ai1eIsolatedCatalogAcceptanceTest.php`. It uses `RefreshDatabase` on sqlite memory. Every product summary is `TEST FIXTURE QA-1E. Not commercial inventory.` IDs are assigned by sqlite for that test run and are not MySQL IDs.

| Fixture | SKU | Price | Notes |
| --- | --- | --- | --- |
| QA-1E Shirt Under 2000 | QA-1E-BLK-S, QA-1E-BLK-M, QA-1E-INACTIVE | ৳1,500 | Published. Black / S and Black / M active. Black / L inactive. Primary image path `qa-1e/shirt.jpg` |
| QA-1E Sale Shirt | QA-1E-SALE | ৳1,800, compare-at ৳2,500 | Published sale |
| QA-1E Silk Shirt | QA-1E-SILK | ৳4,000 | Published, above ৳2,000 and below ৳5,000 |
| QA-1E Sold Out Shirt | QA-1E-OOS | ৳900 | Published, on-hand 0 |
| QA-1E Lamp | QA-1E-LAMP | ৳3,200 | Published in category slug `qa-1e-home`, brand `qa-1e-house` |
| QA-1E Draft Shirt | QA-1E-DRAFT | ৳100 | Draft, `published_at` null |

These rows are test fixtures. They are not commercial inventory.
