# AI-1E responsive QA

Measured in headless Chrome on the homepage with device metrics overridden, then cleared. The concierge launcher was present at every width. Horizontal overflow means `scrollWidth > innerWidth + 1`.

| Width | innerWidth | scrollWidth | Overflow | Launcher |
| --- | --- | --- | --- | --- |
| 320 | 320 | 320 | No | Yes |
| 375 | 375 | 375 | No | Yes |
| 390 | 390 | 390 | No | Yes |
| 430 | 430 | 430 | No | Yes |
| 768 | 768 | 753 | No | Yes |
| 1024 | 1024 | 1009 | No | Yes |
| 1440 | 1440 | 1425 | No | Yes |

The panel opened from the launcher. Escape closed it (`data-concierge-panel` absent afterward). Focus restoration after that close was not separately asserted.

Product cards, variant selectors, and suggested-prompt wrapping were not on screen because the fresh profile had no conversation and the catalog is empty.

Checkout http://127.0.0.1:3000/checkout uses `CheckoutShell`, which does not mount `AILauncher`. The Chrome check found no concierge launcher and no panel, and no horizontal overflow. That is the existing layout, not a new hide rule.

The cart page uses the storefront shell, so the launcher is mounted there. The cart drawer was not opened over the concierge in this pass, so cart-drawer overlap was NOT TESTED.
