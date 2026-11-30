# Project Structure

```text
ShopMind AI/
├── Design/                      # Immutable Stitch HTML/PNG
├── docs/
│   ├── architecture/
│   └── design-audit/            # Phase 00
├── storefront/                  # Next.js storefront
│   └── src/
│       ├── app/
│       ├── components/
│       ├── features/
│       ├── hooks/
│       ├── lib/
│       ├── services/
│       ├── styles/
│       ├── types/
│       └── config/
├── admin/                       # Vite React admin
│   └── src/
│       ├── app/
│       ├── components/
│       ├── features/
│       ├── layouts/
│       ├── routes/
│       ├── services/
│       ├── hooks/
│       ├── types/
│       └── config/
├── backend/                     # Laravel 12 API
│   ├── app/Actions/
│   ├── app/Services/
│   ├── app/Http/Controllers/Api/V1/
│   ├── app/Http/Requests/
│   ├── app/Http/Resources/
│   ├── app/Policies/
│   └── routes/api.php
├── infrastructure/
├── .cursor/rules/
├── ShopMind-AI.code-workspace
└── README.md
```

## Import aliases

- Storefront: `@/*` → `storefront/src/*`
- Admin: `@/*` → `admin/src/*`
