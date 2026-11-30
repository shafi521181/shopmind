# CAT-2 media handling

The importer accepts `media_ids` as existing numeric ids already attached to the same product. Any `http` or `https` value returns `remote_media_not_allowed`. Path fragments, slashes, and non-numeric ids return `invalid_media`.

No file is downloaded. No image is uploaded by the spreadsheet. No media row is deleted or replaced. A new product cannot claim another product's media because the id is checked against the matched product id, which is null for a create.

The shared saree media was not read or written by these tests. Tests use SQLite and `Storage::fake('local')`.
