# CAT-2.1 media reference acceptance

Media import is reference validation. `CatalogTransferService::mediaIds()` reads `product_media`. The only `ProductMedia` call in that service is `find`. The service does not attach media, delete media, change `is_primary`, or download a remote file.

## Rules that ran

On `shopmind_cat21`, `test_media_references_are_checked_and_existing_images_stay` passed and checked:

- an existing media id already attached to the product made the preview `ready`
- execute left the media count at 1
- `is_primary` stayed true
- path stayed `catalog/cat21-local.jpg`
- a repeated id returned `duplicate_media`
- another product's media id returned `invalid_media`
- a value containing `../` returned `invalid_media`
- the media count stayed 1

Create rows cannot claim a media id, because validation requires the id to already belong to the matched product. `http` and `https` values return `remote_media_not_allowed`.

The browser shirt import had an empty `media_ids` cell. The database read showed `media=0`, and the storefront used `/placeholders/product.svg`.

## Result

PASS for the supported reference checks and for preserving an existing image.

This is not a full image import. Remote download, new uploads, and primary-image replacement are not implemented.
