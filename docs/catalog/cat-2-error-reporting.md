# CAT-2 error reporting

`GET /api/v1/staff/catalog/transfers/{id}/errors` returns a CSV string: `row`, `column`, `code`, `message`, `value`. Another staff user receives 403. The value cell is quote-prefixed when it looks like a formula. Messages are the validation text. Exceptions during a group are stored as `group_failed` with “This product group was not saved.” The exception is reported to the log and is not placed in the CSV.

The admin “Download error report” button saves that CSV. The feature test asserts `invalid_price` is present and the words “Stack trace” are absent.
