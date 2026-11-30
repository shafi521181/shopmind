# STAGING-LARAGON-1 — start Storefront on :3011 targeting API :8011 only.
$ErrorActionPreference = "Stop"
Set-Location (Split-Path $PSScriptRoot -Parent)

$env:PORT = "3011"
$env:NEXT_PUBLIC_API_BASE_URL = "http://127.0.0.1:8011/api/v1"
$env:NEXT_PUBLIC_API_ORIGIN = "http://127.0.0.1:8011"
$env:NEXT_PUBLIC_INTEGRATION_MODE = "live"
$env:NEXT_PUBLIC_USE_HOMEPAGE_FIXTURES = "false"
$env:NEXT_PUBLIC_USE_CATALOG_FIXTURES = "false"
$env:NEXT_PUBLIC_USE_CHECKOUT_FIXTURES = "false"
$env:NEXT_PUBLIC_USE_AI_FIXTURES = "false"
$env:NEXT_PUBLIC_USE_AI_COMPARE_FIXTURES = "false"

Write-Host "Starting storefront on http://127.0.0.1:3011 -> API http://127.0.0.1:8011"
npx next dev --port 3011 --hostname 127.0.0.1
