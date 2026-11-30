# Database Domain Ownership Matrix

| # | Domain | Tables (primary) | Owning bounded context | Mutability |
|---|--------|------------------|------------------------|------------|
| 01 | Users / staff / RBAC | `users`*, `teams`, `roles`, `permissions`, `role_permission`, `user_role`, `team_user` | Identity | Users suspended not deleted; RBAC mutable |
| 02 | Customers | `customer_profiles`, `addresses`, `consent_records` | Account | Profiles update-in-place; consent append |
| 03–04 | Catalog | `categories`, `brands`, `attributes`, `attribute_options`, `products`, `product_variants`, `product_attribute_values`, `product_media`, `product_specifications` | Catalog | Soft-delete products/variants |
| 05–06 | Inventory | `warehouses`, `warehouse_bins`, `inventory_balances`, `inventory_reservations`, `inventory_movements`, `stock_transfers`, `stock_transfer_lines` | Inventory | Balances current; movements append-only |
| 07 | Purchasing | `suppliers`, `purchase_orders`, `purchase_order_lines`, `goods_receipts`, `goods_receipt_lines` | Procurement | PO mutable until received; receipts append |
| 08 | Cart | `carts`, `cart_items`, `checkout_sessions` | Checkout | Soft-delete carts; sessions expire |
| 09 | Orders | `orders`, `order_items`, `order_status_histories` | Order | Orders immutable header refs; status via history |
| 10 | Payments | `payment_attempts`, `payment_transactions`, `payment_settlements` | Payments | Append-only financial |
| 11 | Shipments | `shipments`, `shipment_packages`, `shipment_items`, `tracking_events` | Fulfillment | Tracking append-only |
| 12 | Returns | `returns`, `return_items`, `return_inspections`, `refunds` | After-sales | Inspections/refunds append |
| 13 | Promotions | `campaigns`, `coupons`, `coupon_redemptions`, `promotion_rules` | Merchandising | Soft-delete campaigns |
| 14 | Engagement | `wishlists`, `wishlist_items`, `comparison_lists`, `comparison_items`, `recently_viewed` | Engagement | Mutable |
| 15 | Reviews | `reviews`, `review_moderation_events` | UGC | Moderation append |
| 16 | CRM | `support_tickets`, `ticket_messages`, `crm_conversations`, `crm_message_events` | Support | Messages append |
| 17 | AI | `ai_sessions`, `ai_messages`, `ai_recommendations`, `ai_recommendation_approvals` | AI | Messages append; approvals append |
| 18 | CMS | `cms_pages`, `cms_sections`, `cms_articles`, `cms_revisions` | CMS | Revisions append |
| 19 | Loyalty | `loyalty_accounts`, `loyalty_ledger`, `referrals`, `gift_cards`, `store_credit_accounts`, `store_credit_ledger` | Loyalty | Ledgers append-only |
| 20 | B2B | `companies`, `company_contacts`, `rfqs`, `rfq_lines`, `rfq_attachments`, `quotations`, `quotation_lines` | B2B | Quotes versioned |
| 21 | POS | `pos_registers`, `pos_shifts`, `pos_sales` | POS | Deferred launch |
| 22 | Finance | `invoices`, `invoice_lines`, `receivables`, `reconciliation_records` | Finance | Financial append |
| 23 | Audit | `audit_events`, `approval_requests`, `integration_events` | Platform | Append-only |
| 24 | Settings | `settings`, `feature_flags`, `notification_templates`, `notifications`, `webhooks`, `webhook_deliveries` | Platform | Settings upsert; deliveries append |

\* `users` owned by Phase 12 — extended, not duplicated.
