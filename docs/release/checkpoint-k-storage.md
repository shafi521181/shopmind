# Checkpoint K — Storage & Media Readiness

## Actual configuration

| Setting | Local default | Production template |
|---------|---------------|---------------------|
| `FILESYSTEM_DISK` | `local` | `s3` |
| `FILESYSTEM_CLOUD` | `s3` | `s3` |
| AWS/MinIO vars | Empty placeholders | Required when using S3 |

Supporting example: MinIO in `infrastructure/docker-compose.prod.example.yml`.

## Checklist

| Item | Status |
|------|--------|
| Laravel `storage:link` for public disk | Documented for local; prod prefer private + signed URLs / CDN |
| Media upload size | nginx `client_max_body_size 12m` in example |
| Public vs private boundaries | CMS/media should not expose private exports |
| Backup of object storage | Separate from MySQL (see backup doc) |
| Image optimization | Storefront Next/Image; CDN optional |
| CDN | Not configured in-repo — operator choice |
| Permissions | `storage/` + `bootstrap/cache` writable by app user |

## Activation (not executed)

1. Provision bucket (S3 or MinIO).  
2. Set `AWS_*` + `FILESYSTEM_DISK=s3`.  
3. Restrict bucket policy; no public write.  
4. Schedule object backup.  
5. Do **not** migrate production media without approval.

## Gate status

**Prepared** (templates + compose example).  
**BLOCKED** for production object storage — credentials/bucket not provisioned.
