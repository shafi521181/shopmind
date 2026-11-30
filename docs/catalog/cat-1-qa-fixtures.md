# CAT-1 QA fixtures

Shared MySQL was not seeded. The isolated fixtures are created inside `Cat1IsolatedAcceptanceTest` with `RefreshDatabase` and are labeled `TEST FIXTURE CAT-1`.

| Scenario | Isolated fixture |
| --- | --- |
| Under ৳2,000 | QA CAT-1 Shirt at 150000 minor units |
| Multiple variants | Black / M plus a rejected negative-price variant |
| Compare-at sale | 220000 minor units compare-at |
| Category | QA CAT-1 Apparel / QA CAT-1 Shirts |
| Brand | QA CAT-1 House |
| Image | Fake jpeg, primary, alt text set |
| Zero stock | On-hand 0, public availability `out_of_stock` |
| Draft | Hidden before publish and after return to draft |
| Archived | Hidden after archive |

A second published product under ৳5,000 only is the shared saree at ৳2,250, which is operator data, not a fixture this checkpoint inserted.

Sqlite ids are not MySQL ids.
