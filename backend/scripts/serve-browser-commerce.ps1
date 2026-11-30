# STAGING-LARAGON-1 — start isolated API on :8011 using .env.browser-commerce only.
# Prerequisite: shopmind_staging DB + user approved/created; .env.browser-commerce present.
$ErrorActionPreference = "Stop"
Set-Location (Split-Path $PSScriptRoot -Parent)

if (-not (Test-Path ".env.browser-commerce")) {
  Write-Error "Missing .env.browser-commerce. Copy .env.browser-commerce.example and set staging credentials."
}

Write-Host "Starting browser-commerce API on http://127.0.0.1:8011 (env file: .env.browser-commerce)"
php artisan-browser-commerce serve --host=127.0.0.1 --port=8011
