# CAT-2 permissions and security

Every transfer route is inside the staff catalog group. Support staff receive 403 on preview and export. A manager can open only jobs they requested. An admin can open another user's job. The feature test covers the manager cross-user 403.

Upload names are reduced to a basename and a short safe character set. The stored object name is a UUID. `..` is rejected before delete. Files larger than 2 MB and non-CSV/XLSX names are 422. A broken XLSX returns `unreadable_file` and does not throw a stack to the client.

Formulas are rejected on the way in and neutralized on the way out. Remote media URLs are rejected, which avoids the SSRF review that a downloader would require. Execute of a failed preview is 422. Execute of a cancelled job does not create products. A completed job does not run again.

No secrets are written to the error CSV. The shared MySQL catalog was not imported into and was not migrated.
