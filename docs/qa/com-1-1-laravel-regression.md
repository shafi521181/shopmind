# COM-1.1 Laravel regression

## Full suite

Command: PHPUnit via `backend/phpunit.xml` (sqlite `:memory:`, array cache, sync queue). It does not touch MySQL.

Final run after the remittance guard, log `backend/storage/logs/com11-phpunit-final.xml`:

- Tests: 217
- Assertions: 2258
- Failures: 0
- Errors: 0
- Skipped: 0
- Time: 40.89s

An earlier combined run in this checkpoint, before the extra remittance assertions, was 217 tests, 2254 assertions, 0 failures. The four failures from the original COM-1 combined run were already fixed before this checkpoint and did not reappear.

Static analysis: PHPStan is not configured. Pint was not run. Status: NOT TESTED.

## Fix applied

`CodService::createRemittance` locked collected rows and then rejected a collection that already has a `cod_remittance_items` row with `422 duplicate_remittance`.

The unique database index remains `(cod_remittance_id, cod_collection_id)`. It does not by itself stop two remittance headers from claiming the same collection. The locked application check does.

Covered by `PaymentCodShippingReturnTest::test_cod_collection_independent_from_delivery_and_remittance` (second remittance `422 duplicate_remittance`, reversal after remittance `422 collection_remitted`). That test passed (1 test, 19 assertions) and is included in the 217.

No test was deleted. No security assertion was weakened.
