# COM-2A inventory reservations

Reservation still increases `reserved` and leaves `on_hand` unchanged until dispatch. Dispatch calls the existing conversion once. Cancel releases an active reservation once.

| Event | Stock evidence |
| --- | --- |
| Race checkout | Race variant on_hand stayed 1, reserved became 1, one reserve movement |
| Shirt before fulfillment | on_hand 20, reserved 3 after three placed orders |
| Dispatch of `ORD-20261121-LJ0WUAM8` | on_hand 20 to 19 |
| Second dispatch | on_hand stayed 19 |
| Customer cancel | reserved 3 to 2. Second cancel stayed 2 |
| Return request after delivery | Shirt movement count stayed 8 |
| Final shirt balance | on_hand 18, reserved 5 |

The second consumed unit is the delivered return-path order. Final on_hand 18 is the original 20 minus those two dispatches. Reserved 5 belongs to orders that were not cancelled or dispatched. Available stayed non-negative.

No inventory row was edited by hand to force a result. The shared saree was not in this database.
