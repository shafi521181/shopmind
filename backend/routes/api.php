<?php

use App\Http\Controllers\Api\V1\Auth\EmailVerificationNotificationController;
use App\Http\Controllers\Api\V1\Auth\ForgotPasswordController;
use App\Http\Controllers\Api\V1\Auth\LoginController;
use App\Http\Controllers\Api\V1\Auth\LogoutController;
use App\Http\Controllers\Api\V1\Auth\MeController;
use App\Http\Controllers\Api\V1\Auth\OtpController;
use App\Http\Controllers\Api\V1\Auth\RegisterController;
use App\Http\Controllers\Api\V1\Auth\ResetPasswordController;
use App\Http\Controllers\Api\V1\Auth\SessionController;
use App\Http\Controllers\Api\V1\Auth\VerifyEmailController;
use App\Http\Controllers\Api\V1\Catalog\AdminAttributeController;
use App\Http\Controllers\Api\V1\Catalog\AdminAttributeGroupController;
use App\Http\Controllers\Api\V1\Catalog\AdminAttributeValueController;
use App\Http\Controllers\Api\V1\Catalog\AdminBrandController;
use App\Http\Controllers\Api\V1\Catalog\AdminCategoryController;
use App\Http\Controllers\Api\V1\Catalog\AdminMediaController;
use App\Http\Controllers\Api\V1\Admin\AdminCatalogTransferController;
use App\Http\Controllers\Api\V1\Catalog\AdminProductController;
use App\Http\Controllers\Api\V1\Catalog\AdminReviewController;
use App\Http\Controllers\Api\V1\Catalog\AdminVariantController;
use App\Http\Controllers\Api\V1\Catalog\PublicBrandController;
use App\Http\Controllers\Api\V1\Catalog\PublicCategoryController;
use App\Http\Controllers\Api\V1\Catalog\PublicProductController;
use App\Http\Controllers\Api\V1\Catalog\PublicProductReviewSummaryController;
use App\Http\Controllers\Api\V1\Catalog\PublicSearchSuggestionController;
use App\Http\Controllers\Api\V1\Commerce\AdminOrderController;
use App\Http\Controllers\Api\V1\Commerce\AdminOrderFraudRiskController;
use App\Http\Controllers\Api\V1\Commerce\AbandonedCartSettingsAdminController;
use App\Http\Controllers\Api\V1\Commerce\CartController;
use App\Http\Controllers\Api\V1\Commerce\CartRecoveryController;
use App\Http\Controllers\Api\V1\Commerce\CheckoutController;
use App\Http\Controllers\Api\V1\Commerce\CustomerOrderController;
use App\Http\Controllers\Api\V1\Commerce\GuestOrderTrackController;
use App\Http\Controllers\Api\V1\Commerce\FulfillmentController;
use App\Http\Controllers\Api\V1\Fx\AdminFxController;
use App\Http\Controllers\Api\V1\Fx\PublicFxController;
use App\Http\Controllers\Api\V1\HealthController;
use App\Http\Controllers\Api\V1\Testing\IsolationProbeController;
use App\Http\Controllers\Api\V1\Ai\AdminDemandForecastController;
use App\Http\Controllers\Api\V1\Ai\AiAdminController;
use App\Http\Controllers\Api\V1\Ai\AiAssistantController;
use App\Http\Controllers\Api\V1\Ai\AiSearchController;
use App\Http\Controllers\Api\V1\Ai\PublicVisualSearchController;
use App\Http\Controllers\Api\V1\Cms\CmsArticleController;
use App\Http\Controllers\Api\V1\Cms\CmsFormController;
use App\Http\Controllers\Api\V1\Cms\CmsGlobalSectionController;
use App\Http\Controllers\Api\V1\Cms\CmsMediaController;
use App\Http\Controllers\Api\V1\Cms\CmsNavigationController;
use App\Http\Controllers\Api\V1\Cms\CmsPageController;
use App\Http\Controllers\Api\V1\Cms\CmsScheduleController;
use App\Http\Controllers\Api\V1\Cms\SeoRedirectController;
use App\Http\Controllers\Api\V1\Loyalty\RewardsController;
use App\Http\Controllers\Api\V1\Promotions\PromotionController;
use App\Http\Controllers\Api\V1\Crm\ChannelWebhookController;
use App\Http\Controllers\Api\V1\Crm\CrmChannelReadinessController;
use App\Http\Controllers\Api\V1\Mail\MailReadinessController;
use App\Http\Controllers\Api\V1\Infra\InfraReadinessController;
use App\Http\Controllers\Api\V1\Crm\ConversationController;
use App\Http\Controllers\Api\V1\Crm\CrmCampaignController;
use App\Http\Controllers\Api\V1\Crm\CrmCampaignUnsubscribeController;
use App\Http\Controllers\Api\V1\Crm\CustomerCrmController;
use App\Http\Controllers\Api\V1\Crm\KnowledgeBaseController;
use App\Http\Controllers\Api\V1\Crm\SegmentController;
use App\Http\Controllers\Api\V1\Crm\TicketController;
use App\Http\Controllers\Api\V1\Commerce\WishlistController;
use App\Http\Controllers\Api\V1\Payments\CodController;
use App\Http\Controllers\Api\V1\Payments\PaymentController;
use App\Http\Controllers\Api\V1\Payments\PaymentSettingsAdminController;
use App\Http\Controllers\Api\V1\Tracking\PublicTrackingController;
use App\Http\Controllers\Api\V1\Tracking\TrackingSettingsAdminController;
use App\Http\Controllers\Api\V1\Payments\PaymentWebhookController;
use App\Http\Controllers\Api\V1\Returns\ReturnController;
use App\Http\Controllers\Api\V1\Shipping\ShippingController;
use App\Http\Controllers\Api\V1\Shipping\ShippingSettingsAdminController;
use App\Http\Controllers\Api\V1\Shipping\ShippingWebhookController;
use App\Http\Controllers\Api\V1\Inventory\AdjustmentController;
use App\Http\Controllers\Api\V1\Inventory\AlertController;
use App\Http\Controllers\Api\V1\Inventory\BalanceController;
use App\Http\Controllers\Api\V1\Inventory\CycleCountController;
use App\Http\Controllers\Api\V1\Inventory\GoodsReceiptController;
use App\Http\Controllers\Api\V1\Inventory\MovementController;
use App\Http\Controllers\Api\V1\Inventory\PurchaseOrderController;
use App\Http\Controllers\Api\V1\Inventory\ReservationController;
use App\Http\Controllers\Api\V1\Inventory\SupplierController;
use App\Http\Controllers\Api\V1\Inventory\TransferController;
use App\Http\Controllers\Api\V1\Inventory\WarehouseController;
use App\Http\Controllers\Api\V1\B2b\CompanyController;
use App\Http\Controllers\Api\V1\B2b\PricingController;
use App\Http\Controllers\Api\V1\B2b\QuotationController;
use App\Http\Controllers\Api\V1\B2b\RfqController;
use App\Http\Controllers\Api\V1\B2b\StorefrontB2bController;
use App\Http\Controllers\Api\V1\Pos\PosCartController;
use App\Http\Controllers\Api\V1\Pos\PosHardwareController;
use App\Http\Controllers\Api\V1\Pos\PosRegisterController;
use App\Http\Controllers\Api\V1\Pos\PosSaleController;
use App\Http\Controllers\Api\V1\Analytics\AnalyticsController;
use App\Http\Controllers\Api\V1\Finance\FinanceOpsController;
use App\Http\Controllers\Api\V1\Finance\FinanceReportController;
use App\Http\Controllers\Api\V1\Finance\ReconciliationController;
use App\Http\Controllers\Api\V1\Governance\ApprovalGovernanceController;
use App\Http\Controllers\Api\V1\Governance\AuditAdminController;
use App\Http\Controllers\Api\V1\Governance\IntegrationAdminController;
use App\Http\Controllers\Api\V1\Governance\RbacAdminController;
use App\Http\Controllers\Api\V1\Governance\SecurityAdminController;
use App\Http\Controllers\Api\V1\Governance\SettingsAdminController;
use App\Http\Controllers\Api\V1\Governance\StaffUserController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes — /api/v1
|--------------------------------------------------------------------------
|
| Auth strategy: Laravel Sanctum SPA (cookie + CSRF) for storefront & admin.
| CSRF bootstrap: GET /sanctum/csrf-cookie (framework route).
|
*/

Route::prefix('v1')->name('api.v1.')->group(function (): void {
    Route::get('/health', [HealthController::class, 'health'])->name('health');
    Route::get('/ready', [HealthController::class, 'ready'])->name('ready');
    // STAGING-DB-1 — Playwright fail-closed probe (disabled unless COMMERCE_ISOLATION_PROBE=true).
    Route::get('/testing/isolation-probe', IsolationProbeController::class)
        ->middleware('throttle:60,1')
        ->name('testing.isolation-probe');

    Route::prefix('auth')->name('auth.')->group(function (): void {
        Route::post('/register', RegisterController::class)
            ->middleware('throttle:auth')
            ->name('register');

        Route::post('/login', LoginController::class)
            ->middleware('throttle:login')
            ->name('login');

        Route::post('/forgot-password', ForgotPasswordController::class)
            ->middleware('throttle:auth')
            ->name('forgot-password');

        Route::post('/reset-password', ResetPasswordController::class)
            ->middleware('throttle:auth')
            ->name('reset-password');

        Route::get('/email/verify/{id}/{hash}', VerifyEmailController::class)
            ->middleware('throttle:6,1')
            ->name('verification.verify');

        Route::prefix('otp')->name('otp.')->middleware('throttle:otp')->group(function (): void {
            Route::post('/request', [OtpController::class, 'request'])->name('request');
            Route::post('/verify', [OtpController::class, 'verify'])->name('verify');
        });

        Route::middleware(['auth:sanctum', 'account.active'])->group(function (): void {
            Route::post('/logout', LogoutController::class)->name('logout');
            Route::get('/user', MeController::class)->name('user');
            Route::post('/email/verification-notification', EmailVerificationNotificationController::class)
                ->middleware('throttle:6,1')
                ->name('verification.send');
            Route::post('/sessions/revoke-others', [SessionController::class, 'revokeOthers'])
                ->name('sessions.revoke-others');
            Route::post('/sessions/revoke-all', [SessionController::class, 'revokeAll'])
                ->name('sessions.revoke-all');
        });
    });

    // Portal boundary smoke routes (authorization foundation — not full admin modules)
    Route::middleware(['auth:sanctum', 'account.active', 'customer'])
        ->get('/customer/ping', fn () => response()->json(['data' => ['portal' => 'customer']]))
        ->name('customer.ping');

    Route::middleware(['auth:sanctum', 'account.active', 'staff:admin.access'])
        ->get('/staff/ping', fn () => response()->json(['data' => ['portal' => 'staff']]))
        ->name('staff.ping');

    /*
    |--------------------------------------------------------------------------
    | Public catalog — published products only
    |--------------------------------------------------------------------------
    */
    Route::prefix('catalog')->name('catalog.')->group(function (): void {
        Route::get('/search/suggestions', [PublicSearchSuggestionController::class, 'index'])
            ->middleware('throttle:catalog-suggest')
            ->name('search.suggestions');
        Route::get('/products', [PublicProductController::class, 'index'])->name('products.index');
        Route::get('/recommendations', [PublicProductController::class, 'recommendations'])
            ->name('recommendations');
        Route::get('/products/{slug}/recommendations', [PublicProductController::class, 'recommendationsForProduct'])
            ->name('products.recommendations');
        Route::get('/products/{slug}', [PublicProductController::class, 'show'])->name('products.show');
        Route::get('/products/{slug}/review-summary', [PublicProductReviewSummaryController::class, 'show'])
            ->middleware('throttle:ai')
            ->name('products.review-summary');
        Route::get('/facets', [PublicProductController::class, 'facets'])->name('facets');
        Route::get('/categories', [PublicCategoryController::class, 'index'])->name('categories.index');
        Route::get('/categories/{slug}', [PublicCategoryController::class, 'show'])->name('categories.show');
        Route::get('/brands', [PublicBrandController::class, 'index'])->name('brands.index');
        Route::get('/brands/{slug}', [PublicBrandController::class, 'show'])->name('brands.show');
    });

    /*
    |--------------------------------------------------------------------------
    | Staff catalog administration — requires catalog.manage
    |--------------------------------------------------------------------------
    */
    Route::prefix('staff/catalog')
        ->name('staff.catalog.')
        ->middleware(['auth:sanctum', 'account.active', 'staff:catalog.manage'])
        ->group(function (): void {
            Route::get('/products', [AdminProductController::class, 'index'])->name('products.index');
            Route::get('/products/summary', [AdminProductController::class, 'summary'])->name('products.summary');
            Route::post('/products', [AdminProductController::class, 'store'])->name('products.store');
            Route::post('/products/bulk', [AdminProductController::class, 'bulkUpdate'])->name('products.bulk');
            Route::get('/products/bulk/{jobUuid}', [AdminProductController::class, 'bulkShow'])->name('products.bulk.show');
            Route::get('/transfers/template', [AdminCatalogTransferController::class, 'template'])->name('transfers.template');
            Route::post('/transfers/preview', [AdminCatalogTransferController::class, 'preview'])->name('transfers.preview');
            Route::get('/transfers/history', [AdminCatalogTransferController::class, 'history'])->name('transfers.history');
            Route::post('/transfers/export', [AdminCatalogTransferController::class, 'export'])->name('transfers.export');
            Route::get('/transfers/{jobUuid}', [AdminCatalogTransferController::class, 'show'])->name('transfers.show');
            Route::get('/transfers/{jobUuid}/errors', [AdminCatalogTransferController::class, 'errors'])->name('transfers.errors');
            Route::post('/transfers/{jobUuid}/execute', [AdminCatalogTransferController::class, 'execute'])->name('transfers.execute');
            Route::post('/transfers/{jobUuid}/cancel', [AdminCatalogTransferController::class, 'cancel'])->name('transfers.cancel');
            Route::get('/products/{product}', [AdminProductController::class, 'show'])->name('products.show');
            Route::patch('/products/{product}', [AdminProductController::class, 'update'])->name('products.update');
            Route::delete('/products/{product}', [AdminProductController::class, 'destroy'])->name('products.destroy');
            Route::post('/products/{product}/status', [AdminProductController::class, 'transition'])->name('products.status');
            Route::post('/products/{product}/duplicate', [AdminProductController::class, 'duplicate'])->name('products.duplicate');
            Route::post('/products/{product}/ai-suggest', [AdminProductController::class, 'aiSuggest'])->name('products.ai-suggest');
            Route::put('/products/{product}/specifications', [AdminProductController::class, 'syncSpecifications'])->name('products.specifications');
            Route::put('/products/{product}/attribute-values', [AdminProductController::class, 'syncAttributeValues'])->name('products.attribute-values');
            Route::put('/products/{product}/relations', [AdminProductController::class, 'syncRelations'])->name('products.relations');

            Route::post('/products/{product}/variants', [AdminVariantController::class, 'store'])->name('variants.store');
            Route::patch('/products/{product}/variants/{variant}', [AdminVariantController::class, 'update'])->name('variants.update');
            Route::delete('/products/{product}/variants/{variant}', [AdminVariantController::class, 'destroy'])->name('variants.destroy');

            Route::post('/products/{product}/media', [AdminMediaController::class, 'store'])->name('media.store');
            Route::post('/products/{product}/media/attach', [AdminMediaController::class, 'attach'])->name('media.attach');
            Route::get('/media', [AdminMediaController::class, 'index'])->name('media.index');
            Route::patch('/media/{media}', [AdminMediaController::class, 'update'])->name('media.update');
            Route::put('/products/{product}/media/reorder', [AdminMediaController::class, 'reorder'])->name('media.reorder');
            Route::delete('/products/{product}/media/{media}', [AdminMediaController::class, 'destroy'])->name('media.destroy');

            Route::get('/categories', [AdminCategoryController::class, 'index'])->name('categories.index');
            Route::post('/categories', [AdminCategoryController::class, 'store'])->name('categories.store');
            Route::post('/categories/bulk-visibility', [AdminCategoryController::class, 'bulkVisibility'])->name('categories.bulk-visibility');
            Route::get('/categories/{category}', [AdminCategoryController::class, 'show'])->name('categories.show');
            Route::patch('/categories/{category}', [AdminCategoryController::class, 'update'])->name('categories.update');
            Route::delete('/categories/{category}', [AdminCategoryController::class, 'destroy'])->name('categories.destroy');
            Route::put('/categories/{category}/specification-templates', [AdminCategoryController::class, 'syncTemplates'])->name('categories.templates');
            Route::put('/categories/{category}/attributes', [AdminCategoryController::class, 'syncAttributes'])->name('categories.attributes');

            Route::get('/brands', [AdminBrandController::class, 'index'])->name('brands.index');
            Route::post('/brands', [AdminBrandController::class, 'store'])->name('brands.store');
            Route::post('/brands/bulk-visibility', [AdminBrandController::class, 'bulkVisibility'])->name('brands.bulk-visibility');
            Route::get('/brands/{brand}', [AdminBrandController::class, 'show'])->name('brands.show');
            Route::patch('/brands/{brand}', [AdminBrandController::class, 'update'])->name('brands.update');
            Route::delete('/brands/{brand}', [AdminBrandController::class, 'destroy'])->name('brands.destroy');

            Route::get('/attribute-groups', [AdminAttributeGroupController::class, 'index'])->name('attribute-groups.index');
            Route::post('/attribute-groups', [AdminAttributeGroupController::class, 'store'])->name('attribute-groups.store');
            Route::patch('/attribute-groups/{attributeGroup}', [AdminAttributeGroupController::class, 'update'])->name('attribute-groups.update');
            Route::delete('/attribute-groups/{attributeGroup}', [AdminAttributeGroupController::class, 'destroy'])->name('attribute-groups.destroy');

            Route::get('/attributes', [AdminAttributeController::class, 'index'])->name('attributes.index');
            Route::post('/attributes', [AdminAttributeController::class, 'store'])->name('attributes.store');
            Route::get('/attributes/{attribute}', [AdminAttributeController::class, 'show'])->name('attributes.show');
            Route::patch('/attributes/{attribute}', [AdminAttributeController::class, 'update'])->name('attributes.update');
            Route::delete('/attributes/{attribute}', [AdminAttributeController::class, 'destroy'])->name('attributes.destroy');

            Route::get('/attributes/{attribute}/values', [AdminAttributeValueController::class, 'index'])->name('attribute-values.index');
            Route::post('/attributes/{attribute}/values', [AdminAttributeValueController::class, 'store'])->name('attribute-values.store');
            Route::put('/attributes/{attribute}/values/order', [AdminAttributeValueController::class, 'reorder'])->name('attribute-values.reorder');
            Route::patch('/attributes/{attribute}/values/{value}', [AdminAttributeValueController::class, 'update'])->name('attribute-values.update');
            Route::delete('/attributes/{attribute}/values/{value}', [AdminAttributeValueController::class, 'destroy'])->name('attribute-values.destroy');
        });

    /*
    |--------------------------------------------------------------------------
    | Staff inventory & procurement — requires inventory.manage
    |--------------------------------------------------------------------------
    */
    Route::prefix('staff/inventory')
        ->name('staff.inventory.')
        ->middleware(['auth:sanctum', 'account.active', 'staff:inventory.manage'])
        ->group(function (): void {
            Route::get('/warehouses', [WarehouseController::class, 'index'])->name('warehouses.index');
            Route::post('/warehouses', [WarehouseController::class, 'store'])->name('warehouses.store');
            Route::get('/warehouses/{warehouse}', [WarehouseController::class, 'show'])->name('warehouses.show');
            Route::patch('/warehouses/{warehouse}', [WarehouseController::class, 'update'])->name('warehouses.update');
            Route::post('/warehouses/{warehouse}/bins', [WarehouseController::class, 'storeBin'])->name('warehouses.bins.store');

            Route::get('/balances', [BalanceController::class, 'index'])->name('balances.index');
            Route::get('/balances/export', [BalanceController::class, 'export'])->name('balances.export');
            Route::get('/variants/lookup', [BalanceController::class, 'variantLookup'])->name('variants.lookup');
            Route::get('/balances/{balance}', [BalanceController::class, 'show'])->name('balances.show');
            Route::patch('/balances/{balance}/reorder', [BalanceController::class, 'updateReorder'])->name('balances.reorder');

            Route::get('/movements', [MovementController::class, 'index'])->name('movements.index');

            Route::get('/reservations', [ReservationController::class, 'index'])->name('reservations.index');
            Route::post('/reservations', [ReservationController::class, 'store'])->name('reservations.store');
            Route::post('/reservations/{reservation}/release', [ReservationController::class, 'release'])->name('reservations.release');
            Route::post('/reservations/{reservation}/convert', [ReservationController::class, 'convert'])->name('reservations.convert');
            Route::post('/reservations/expire-due', [ReservationController::class, 'expireDue'])->name('reservations.expire');

            Route::get('/adjustments', [AdjustmentController::class, 'index'])->name('adjustments.index');
            Route::post('/adjustments', [AdjustmentController::class, 'store'])->name('adjustments.store');
            Route::post('/adjustments/reclassify', [AdjustmentController::class, 'reclassify'])->name('adjustments.reclassify');
            Route::post('/adjustments/{adjustment}/approve', [AdjustmentController::class, 'approve'])
                ->middleware('staff:inventory.approve')
                ->name('adjustments.approve');
            Route::post('/adjustments/{adjustment}/reject', [AdjustmentController::class, 'reject'])
                ->middleware('staff:inventory.approve')
                ->name('adjustments.reject');

            Route::get('/transfers', [TransferController::class, 'index'])->name('transfers.index');
            Route::post('/transfers', [TransferController::class, 'store'])->name('transfers.store');
            Route::get('/transfers/{transfer}', [TransferController::class, 'show'])->name('transfers.show');
            Route::post('/transfers/{transfer}/ship', [TransferController::class, 'ship'])->name('transfers.ship');
            Route::post('/transfers/{transfer}/receive', [TransferController::class, 'receive'])->name('transfers.receive');
            Route::post('/transfers/{transfer}/cancel', [TransferController::class, 'cancel'])->name('transfers.cancel');

            Route::get('/suppliers', [SupplierController::class, 'index'])->name('suppliers.index');
            Route::post('/suppliers', [SupplierController::class, 'store'])->name('suppliers.store');
            Route::get('/suppliers/{supplier}', [SupplierController::class, 'show'])->name('suppliers.show');
            Route::patch('/suppliers/{supplier}', [SupplierController::class, 'update'])->name('suppliers.update');
            Route::put('/suppliers/{supplier}/variants', [SupplierController::class, 'syncVariants'])->name('suppliers.variants');

            Route::get('/purchase-orders', [PurchaseOrderController::class, 'index'])->name('purchase-orders.index');
            Route::post('/purchase-orders', [PurchaseOrderController::class, 'store'])->name('purchase-orders.store');
            Route::get('/purchase-orders/{purchaseOrder}', [PurchaseOrderController::class, 'show'])->name('purchase-orders.show');
            Route::post('/purchase-orders/{purchaseOrder}/submit', [PurchaseOrderController::class, 'submit'])->name('purchase-orders.submit');
            Route::post('/purchase-orders/{purchaseOrder}/cancel', [PurchaseOrderController::class, 'cancel'])->name('purchase-orders.cancel');

            Route::post('/goods-receipts', [GoodsReceiptController::class, 'store'])->name('goods-receipts.store');

            Route::post('/cycle-counts', [CycleCountController::class, 'store'])->name('cycle-counts.store');
            Route::get('/cycle-counts/{cycleCount}', [CycleCountController::class, 'show'])->name('cycle-counts.show');
            Route::post('/cycle-counts/{cycleCount}/post', [CycleCountController::class, 'post'])->name('cycle-counts.post');

            Route::get('/alerts', [AlertController::class, 'index'])->name('alerts.index');
            Route::post('/alerts/{alert}/acknowledge', [AlertController::class, 'acknowledge'])->name('alerts.acknowledge');
            Route::get('/replenishment-suggestions', [AlertController::class, 'replenishment'])->name('replenishment');
        });

    /*
    |--------------------------------------------------------------------------
    | Cart & checkout (guest + authenticated)
    |--------------------------------------------------------------------------
    */
    Route::prefix('cart')->name('cart.')->group(function (): void {
        Route::get('/', [CartController::class, 'show'])->name('show');
        Route::post('/items', [CartController::class, 'addItem'])->name('items.add');
        Route::patch('/items/{item}', [CartController::class, 'updateItem'])->name('items.update');
        Route::delete('/items/{item}', [CartController::class, 'removeItem'])->name('items.remove');
        Route::post('/coupon', [CartController::class, 'applyCoupon'])->name('coupon.apply');
        Route::delete('/coupon', [CartController::class, 'clearCoupon'])->name('coupon.clear');
        Route::post('/recover', [CartRecoveryController::class, 'redeem'])->name('recover');
        Route::post('/merge', [CartController::class, 'merge'])
            ->middleware(['auth:sanctum', 'account.active', 'customer'])
            ->name('merge');
    });

    // WISH-1 — authenticated wishlist; guests keep localStorage until sync-on-login
    Route::prefix('wishlist')
        ->name('wishlist.')
        ->middleware(['auth:sanctum', 'account.active', 'customer'])
        ->group(function (): void {
            Route::get('/', [WishlistController::class, 'index'])->name('index');
            Route::get('/contains', [WishlistController::class, 'contains'])->name('contains');
            Route::post('/items', [WishlistController::class, 'store'])->name('items.store');
            Route::delete('/items/{item}', [WishlistController::class, 'destroyItem'])->name('items.destroy');
            Route::delete('/products/{productId}', [WishlistController::class, 'destroyByProduct'])->name('products.destroy');
            Route::post('/sync', [WishlistController::class, 'sync'])->name('sync');
        });

    Route::prefix('checkout')->name('checkout.')->group(function (): void {
        Route::post('/shipping-quote', [CheckoutController::class, 'quoteShipping'])->name('shipping-quote');
        Route::post('/sessions', [CheckoutController::class, 'start'])->name('sessions.start');
        Route::get('/sessions/{checkoutToken}', [CheckoutController::class, 'show'])->name('sessions.show');
        Route::post('/sessions/{checkoutToken}/submit', [CheckoutController::class, 'submit'])->name('sessions.submit');
    });

    Route::post('/orders/track', [GuestOrderTrackController::class, 'verify'])
        ->middleware('throttle:order-track')
        ->name('orders.track');

    Route::prefix('customer/orders')
        ->name('customer.orders.')
        ->middleware(['auth:sanctum', 'account.active', 'customer'])
        ->group(function (): void {
            Route::get('/summary', [CustomerOrderController::class, 'summary'])->name('summary');
            Route::get('/', [CustomerOrderController::class, 'index'])->name('index');
            Route::get('/{orderNumber}', [CustomerOrderController::class, 'show'])->name('show');
            Route::post('/{orderNumber}/cancel', [CustomerOrderController::class, 'cancel'])->name('cancel');
        });

    Route::get('/customer/returns', [ReturnController::class, 'customerIndex'])
        ->middleware(['auth:sanctum', 'account.active', 'customer'])
        ->name('customer.returns.index');

    Route::prefix('staff/orders')
        ->name('staff.orders.')
        ->middleware(['auth:sanctum', 'account.active', 'staff:orders.manage'])
        ->group(function (): void {
            Route::get('/', [AdminOrderController::class, 'index'])->name('index');
            Route::get('/summary', [AdminOrderController::class, 'summary'])->name('summary');
            Route::get('/{orderNumber}', [AdminOrderController::class, 'show'])->name('show');
            Route::get('/{orderNumber}/packing-slip', [AdminOrderController::class, 'packingSlip'])->name('packing-slip');
            Route::get('/{orderNumber}/fraud-risk', [AdminOrderFraudRiskController::class, 'show'])
                ->name('fraud-risk.show');
            Route::post('/{orderNumber}/fraud-risk/reassess', [AdminOrderFraudRiskController::class, 'reassess'])
                ->name('fraud-risk.reassess');
            Route::patch('/{orderNumber}/fraud-risk/review', [AdminOrderFraudRiskController::class, 'review'])
                ->name('fraud-risk.review');
            Route::post('/{orderNumber}/notes', [AdminOrderController::class, 'addNote'])->name('notes.store');
            Route::post('/{orderNumber}/cancel', [AdminOrderController::class, 'cancel'])->name('cancel');
            Route::post('/{orderNumber}/payment-status', [AdminOrderController::class, 'updatePaymentStatus'])->name('payment-status');

            Route::post('/{orderNumber}/confirm', [FulfillmentController::class, 'confirm'])->name('confirm');
            Route::post('/{orderNumber}/allocate', [FulfillmentController::class, 'allocate'])->name('allocate');
            Route::post('/{orderNumber}/pick-tasks', [FulfillmentController::class, 'createPickTask'])->name('pick-tasks');
            Route::post('/pick-tasks/{pickTask}/start', [FulfillmentController::class, 'startPick'])->name('pick-tasks.start');
            Route::post('/pick-tasks/{pickTask}/complete', [FulfillmentController::class, 'completePick'])->name('pick-tasks.complete');
            Route::post('/{orderNumber}/pack', [FulfillmentController::class, 'pack'])->name('pack');
            Route::post('/shipments/{shipment}/dispatch', [FulfillmentController::class, 'dispatch'])->name('shipments.dispatch');
            Route::post('/shipments/{shipment}/deliver', [FulfillmentController::class, 'deliver'])->name('shipments.deliver');
            Route::post('/shipments/{shipment}/exception', [FulfillmentController::class, 'exception'])->name('shipments.exception');
            Route::post('/allocations/{allocation}/reverse', [FulfillmentController::class, 'reverseAllocation'])->name('allocations.reverse');
        });

    /*
    |--------------------------------------------------------------------------
    | Payments, COD, shipping, returns (Phase 17)
    |--------------------------------------------------------------------------
    */
    Route::post('/webhooks/payments/{provider}', PaymentWebhookController::class)
        ->middleware('throttle:60,1')
        ->name('webhooks.payments');

    // SHIP-1C — courier webhooks are signal-only; status is re-fetched from provider APIs.
    Route::post('/webhooks/shipping/pathao', [ShippingWebhookController::class, 'pathao'])
        ->middleware('throttle:120,1')
        ->name('webhooks.shipping.pathao');
    Route::post('/webhooks/shipping/steadfast', [ShippingWebhookController::class, 'steadfast'])
        ->middleware('throttle:120,1')
        ->name('webhooks.shipping.steadfast');

    // Browser return URLs (not authoritative for capture — see PaymentCallbackController).
    Route::get('/payments/callbacks/sslcommerz/success', [\App\Http\Controllers\Api\V1\Payments\PaymentCallbackController::class, 'sslcommerzSuccess'])
        ->middleware('throttle:60,1')
        ->name('payments.callbacks.sslcommerz.success');
    Route::post('/payments/callbacks/sslcommerz/success', [\App\Http\Controllers\Api\V1\Payments\PaymentCallbackController::class, 'sslcommerzSuccess'])
        ->middleware('throttle:60,1');
    Route::match(['get', 'post'], '/payments/callbacks/sslcommerz/fail', [\App\Http\Controllers\Api\V1\Payments\PaymentCallbackController::class, 'sslcommerzFail'])
        ->middleware('throttle:60,1')
        ->name('payments.callbacks.sslcommerz.fail');
    Route::match(['get', 'post'], '/payments/callbacks/sslcommerz/cancel', [\App\Http\Controllers\Api\V1\Payments\PaymentCallbackController::class, 'sslcommerzCancel'])
        ->middleware('throttle:60,1')
        ->name('payments.callbacks.sslcommerz.cancel');
    Route::match(['get', 'post'], '/payments/callbacks/bkash', [\App\Http\Controllers\Api\V1\Payments\PaymentCallbackController::class, 'bkash'])
        ->middleware('throttle:60,1')
        ->name('payments.callbacks.bkash');

    Route::get('/shipping/serviceability', [ShippingController::class, 'serviceability'])
        ->name('shipping.serviceability');

    // PAY-1A — public method catalog (no secrets). Initiate accepts guest_access_token or sanctum.
    Route::get('/payments/methods', [PaymentController::class, 'methods'])
        ->middleware('throttle:60,1')
        ->name('payments.methods');
    Route::post('/orders/{orderNumber}/payments/initiate', [PaymentController::class, 'initiate'])
        ->middleware(['throttle:30,1'])
        ->name('payments.initiate');
    Route::post('/payments/sandbox/{attemptRef}/complete', [PaymentController::class, 'completeSandbox'])
        ->middleware(['throttle:30,1'])
        ->name('payments.sandbox.complete');

    Route::middleware(['auth:sanctum', 'account.active'])->group(function (): void {
        Route::post('/returns', [ReturnController::class, 'store'])->name('returns.store');
        Route::get('/returns/{productReturn}', [ReturnController::class, 'show'])->name('returns.show');
    });

    Route::prefix('staff')
        ->middleware(['auth:sanctum', 'account.active', 'staff:orders.manage'])
        ->group(function (): void {
            Route::post('/payments/attempts/{attempt}/reconcile', [PaymentController::class, 'reconcile'])
                ->name('staff.payments.reconcile');

            Route::get('/cod/orders/{orderNumber}', [CodController::class, 'show'])->name('staff.cod.show');
            Route::post('/cod/collections/{collection}/collect', [CodController::class, 'collect'])->name('staff.cod.collect');
            Route::post('/cod/collections/{collection}/reverse', [CodController::class, 'reverse'])
                ->middleware('staff:finance.manage')
                ->name('staff.cod.reverse');
            Route::post('/cod/collections/{collection}/delivered', [CodController::class, 'markDelivered'])->name('staff.cod.delivered');
            Route::post('/cod/remittances', [CodController::class, 'createRemittance'])->name('staff.cod.remittances');
            Route::post('/cod/remittances/{remittance}/reconcile', [CodController::class, 'reconcileRemittance'])->name('staff.cod.remittances.reconcile');

            Route::post('/shipments/{shipment}/register', [ShippingController::class, 'register'])->name('staff.shipments.register');
            Route::post('/shipments/{shipment}/sync-tracking', [ShippingController::class, 'syncTracking'])->name('staff.shipments.sync-tracking');
            Route::post('/shipments/{shipment}/delivery-exception', [ShippingController::class, 'exception'])->name('staff.shipments.exception');

            Route::get('/returns', [ReturnController::class, 'staffIndex'])->name('staff.returns.index');
            Route::post('/returns/{productReturn}/authorize', [ReturnController::class, 'authorizeReturn'])->name('staff.returns.authorize');
            Route::post('/returns/{productReturn}/receive', [ReturnController::class, 'receive'])->name('staff.returns.receive');
            Route::post('/returns/{productReturn}/inspect', [ReturnController::class, 'inspect'])->name('staff.returns.inspect');
            Route::post('/returns/{productReturn}/restock-decision', [ReturnController::class, 'restockDecision'])->name('staff.returns.restock');
            Route::post('/returns/{productReturn}/approve-refund', [ReturnController::class, 'approveRefund'])->name('staff.returns.approve-refund');
            Route::post('/returns/{productReturn}/execute-refund', [ReturnController::class, 'executeRefund'])->name('staff.returns.execute-refund');
        });

    /*
    |--------------------------------------------------------------------------
    | CMS / SEO / Promotions / Rewards (Phase 20)
    |--------------------------------------------------------------------------
    */
    Route::prefix('cms')->name('cms.')->group(function (): void {
        Route::get('/homepage', [CmsPageController::class, 'homepage'])->name('homepage');
        Route::get('/pages/{slug}', [CmsPageController::class, 'publicShow'])->name('pages.show');
        Route::get('/global-sections', [CmsGlobalSectionController::class, 'publicIndex'])->name('global-sections.index');
        Route::get('/articles', [CmsArticleController::class, 'index'])->name('articles.index');
        Route::get('/articles/{slug}', [CmsArticleController::class, 'show'])->name('articles.show');
        Route::get('/redirects/resolve', [SeoRedirectController::class, 'resolve'])->name('redirects.resolve');
        Route::get('/seo/settings', [SeoRedirectController::class, 'publicSettings'])->name('seo.settings');
        Route::get('/preview', [CmsPageController::class, 'publicPreview'])->name('preview');
        Route::get('/navigation/{location}', [CmsNavigationController::class, 'publicShow'])->name('navigation.show');
        Route::post('/forms/{key}/submit', [CmsFormController::class, 'publicSubmit'])
            ->middleware('throttle:30,1')
            ->name('forms.submit');
    });

    Route::post('/promotions/quote', [PromotionController::class, 'quote'])->name('promotions.quote');
    Route::get('/promotions/campaigns/active', [PromotionController::class, 'publicActiveCampaigns'])
        ->name('promotions.campaigns.active');

    // TRACK-1 — public measurement config + consent-gated browser event ack (mock transport)
    Route::prefix('tracking')->name('tracking.')->group(function (): void {
        Route::get('/config', [PublicTrackingController::class, 'config'])->name('config');
        Route::post('/consent', [PublicTrackingController::class, 'updateConsent'])
            ->middleware('throttle:30,1')
            ->name('consent');
        Route::post('/events', [PublicTrackingController::class, 'recordBrowserEvent'])
            ->middleware('throttle:60,1')
            ->name('events');
    });

    // FX-1 — display currencies / conversion (BDT settlement; no live FX HTTP)
    Route::prefix('fx')->name('fx.')->middleware('throttle:60,1')->group(function (): void {
        Route::get('/currencies', [PublicFxController::class, 'currencies'])->name('currencies');
        Route::get('/convert', [PublicFxController::class, 'convert'])->name('convert');
    });

    Route::middleware(['auth:sanctum', 'account.active'])->group(function (): void {
        Route::get('/me/rewards', [RewardsController::class, 'myBalances'])->name('me.rewards');
        Route::get('/me/rewards/loyalty/ledger', [RewardsController::class, 'myLedger'])->name('me.loyalty.ledger');
        Route::post('/me/rewards/loyalty/quote', [RewardsController::class, 'quoteRedeem'])->name('me.loyalty.quote');
        Route::post('/me/rewards/loyalty/burn', [RewardsController::class, 'burn'])->name('me.loyalty.burn');
        Route::post('/me/rewards/store-credit/debit', [RewardsController::class, 'debitStore'])->name('me.store-credit.debit');
        Route::post('/me/rewards/gift-cards/redeem', [RewardsController::class, 'redeemGiftCard'])->name('me.gift-cards.redeem');
        Route::get('/me/rewards/referrals', [RewardsController::class, 'myReferrals'])->name('me.referrals.index');
        Route::post('/me/rewards/referrals', [RewardsController::class, 'createReferral'])->name('me.referrals.create');
        Route::post('/me/rewards/referrals/attach', [RewardsController::class, 'attachReferral'])->name('me.referrals.attach');
        Route::get('/me/b2b/status', [StorefrontB2bController::class, 'status'])->name('me.b2b.status');
        Route::post('/me/b2b/pricing/quote', [StorefrontB2bController::class, 'quote'])->name('me.b2b.pricing.quote');
    });

    Route::prefix('staff')
        ->middleware(['auth:sanctum', 'account.active', 'staff:cms.view'])
        ->group(function (): void {
            Route::get('/cms/section-schemas', [CmsPageController::class, 'sectionSchemas'])->name('staff.cms.section-schemas');
            Route::get('/cms/pages', [CmsPageController::class, 'index'])->name('staff.cms.pages.index');
            Route::get('/cms/pages/{page}', [CmsPageController::class, 'show'])->name('staff.cms.pages.show');
            Route::get('/cms/pages/{page}/sections', [CmsPageController::class, 'listSections'])->name('staff.cms.pages.sections.index');
            Route::get('/cms/pages/{page}/revisions', [CmsPageController::class, 'revisions'])->name('staff.cms.pages.revisions');
            Route::get('/cms/pages/{page}/revisions/compare', [CmsPageController::class, 'compareRevisions'])->name('staff.cms.pages.revisions.compare');
            Route::get('/cms/global-sections', [CmsGlobalSectionController::class, 'index'])->name('staff.cms.global-sections.index');
            Route::get('/cms/global-sections/{globalSection}', [CmsGlobalSectionController::class, 'show'])->name('staff.cms.global-sections.show');
            Route::get('/cms/media', [CmsMediaController::class, 'index'])->name('staff.cms.media.index');
            Route::get('/cms/navigation', [CmsNavigationController::class, 'index'])->name('staff.cms.nav.index');
            Route::get('/cms/navigation/{navigationMenu}', [CmsNavigationController::class, 'show'])->name('staff.cms.nav.show');
            Route::get('/cms/forms', [CmsFormController::class, 'index'])->name('staff.cms.forms.index');
            Route::get('/cms/forms/{key}', [CmsFormController::class, 'show'])->name('staff.cms.forms.show');
            Route::get('/cms/forms/{formDefinition}/submissions', [CmsFormController::class, 'submissions'])->name('staff.cms.forms.submissions');
            Route::get('/cms/schedules', [CmsScheduleController::class, 'index'])->name('staff.cms.schedules.index');
            Route::get('/cms/articles', [CmsArticleController::class, 'adminIndex'])->name('staff.cms.articles.index');
            Route::get('/cms/articles/{article}', [CmsArticleController::class, 'adminShow'])->name('staff.cms.articles.show');
            Route::get('/cms/redirects', [SeoRedirectController::class, 'index'])->name('staff.cms.redirects.index');
            Route::get('/seo/audit', [SeoRedirectController::class, 'audit'])->name('staff.seo.audit');
        });

    Route::prefix('staff')
        ->middleware(['auth:sanctum', 'account.active', 'staff:cms.manage'])
        ->group(function (): void {
            Route::post('/cms/pages', [CmsPageController::class, 'store'])->name('staff.cms.pages.store');
            Route::patch('/cms/pages/{page}', [CmsPageController::class, 'update'])->name('staff.cms.pages.update');
            Route::post('/cms/pages/{page}/duplicate', [CmsPageController::class, 'duplicate'])->name('staff.cms.pages.duplicate');
            Route::post('/cms/pages/{page}/archive', [CmsPageController::class, 'archive'])->name('staff.cms.pages.archive');
            Route::post('/cms/pages/{page}/restore', [CmsPageController::class, 'restore'])->name('staff.cms.pages.restore');
            Route::post('/cms/pages/{page}/sections', [CmsPageController::class, 'upsertSection'])->name('staff.cms.pages.sections');
            Route::post('/cms/pages/{page}/sections/batch', [CmsPageController::class, 'batchSections'])->name('staff.cms.pages.sections.batch');
            Route::post('/cms/pages/{page}/sections/reorder', [CmsPageController::class, 'reorderSections'])->name('staff.cms.pages.sections.reorder');
            Route::patch('/cms/pages/{page}/sections/{section}', [CmsPageController::class, 'updateSection'])->name('staff.cms.pages.sections.update');
            Route::post('/cms/pages/{page}/sections/{section}/enable', [CmsPageController::class, 'enableSection'])->name('staff.cms.pages.sections.enable');
            Route::post('/cms/pages/{page}/sections/{section}/visibility', [CmsPageController::class, 'visibilitySection'])->name('staff.cms.pages.sections.visibility');
            Route::post('/cms/pages/{page}/sections/{section}/duplicate', [CmsPageController::class, 'duplicateSection'])->name('staff.cms.pages.sections.duplicate');
            Route::delete('/cms/pages/{page}/sections/{section}', [CmsPageController::class, 'deleteSection'])->name('staff.cms.pages.sections.delete');
            Route::post('/cms/pages/{page}/submit', [CmsPageController::class, 'submit'])->name('staff.cms.pages.submit');
            Route::post('/cms/pages/{page}/preview-token', [CmsPageController::class, 'issuePreview'])->name('staff.cms.pages.preview');

            Route::post('/cms/global-sections', [CmsGlobalSectionController::class, 'store'])->name('staff.cms.global-sections.store');
            Route::patch('/cms/global-sections/{globalSection}', [CmsGlobalSectionController::class, 'update'])->name('staff.cms.global-sections.update');
            Route::post('/cms/global-sections/{globalSection}/archive', [CmsGlobalSectionController::class, 'archive'])->name('staff.cms.global-sections.archive');
            Route::post('/cms/global-sections/{globalSection}/attach', [CmsGlobalSectionController::class, 'attach'])->name('staff.cms.global-sections.attach');
            Route::post('/cms/sections/{section}/detach-global', [CmsGlobalSectionController::class, 'detach'])->name('staff.cms.sections.detach-global');

            Route::post('/cms/media', [CmsMediaController::class, 'store'])->name('staff.cms.media.store');
            Route::patch('/cms/media/{mediaAsset}', [CmsMediaController::class, 'update'])->name('staff.cms.media.update');
            Route::delete('/cms/media/{mediaAsset}', [CmsMediaController::class, 'destroy'])->name('staff.cms.media.destroy');
            Route::post('/cms/media/{mediaAsset}/usages', [CmsMediaController::class, 'attach'])->name('staff.cms.media.attach');
            Route::delete('/cms/media-usages/{mediaUsage}', [CmsMediaController::class, 'detach'])->name('staff.cms.media.detach');

            Route::post('/cms/navigation', [CmsNavigationController::class, 'upsertMenu'])->name('staff.cms.nav.upsert');
            Route::post('/cms/navigation/{navigationMenu}/items', [CmsNavigationController::class, 'addItem'])->name('staff.cms.nav.items.add');
            Route::patch('/cms/navigation-items/{navigationItem}', [CmsNavigationController::class, 'updateItem'])->name('staff.cms.nav.items.update');
            Route::delete('/cms/navigation-items/{navigationItem}', [CmsNavigationController::class, 'deleteItem'])->name('staff.cms.nav.items.delete');
            Route::post('/cms/navigation/{navigationMenu}/reorder', [CmsNavigationController::class, 'reorder'])->name('staff.cms.nav.reorder');

            Route::post('/cms/forms', [CmsFormController::class, 'upsert'])->name('staff.cms.forms.upsert');
            Route::post('/cms/form-submissions/{formSubmission}/handle', [CmsFormController::class, 'markHandled'])->name('staff.cms.forms.handle');

            Route::post('/cms/articles', [CmsArticleController::class, 'store'])->name('staff.cms.articles.store');
            Route::patch('/cms/articles/{article}', [CmsArticleController::class, 'update'])->name('staff.cms.articles.update');
            Route::post('/cms/articles/{article}/submit', [CmsArticleController::class, 'submit'])->name('staff.cms.articles.submit');
            Route::post('/cms/redirects', [SeoRedirectController::class, 'store'])->name('staff.cms.redirects');
            Route::patch('/cms/redirects/{seoRedirect}', [SeoRedirectController::class, 'update'])->name('staff.cms.redirects.update');
            Route::delete('/cms/redirects/{seoRedirect}', [SeoRedirectController::class, 'destroy'])->name('staff.cms.redirects.delete');
        });

    Route::prefix('staff')
        ->middleware(['auth:sanctum', 'account.active', 'staff:cms.publish'])
        ->group(function (): void {
            Route::post('/cms/pages/{page}/approve', [CmsPageController::class, 'approve'])->name('staff.cms.pages.approve');
            Route::post('/cms/pages/{page}/reject', [CmsPageController::class, 'reject'])->name('staff.cms.pages.reject');
            Route::post('/cms/pages/{page}/publish', [CmsPageController::class, 'publish'])->name('staff.cms.pages.publish');
            Route::post('/cms/pages/{page}/cancel-schedule', [CmsPageController::class, 'cancelSchedule'])->name('staff.cms.pages.cancel-schedule');
            Route::post('/cms/pages/{page}/rollback', [CmsPageController::class, 'rollback'])->name('staff.cms.pages.rollback');
            Route::post('/cms/global-sections/{globalSection}/publish', [CmsGlobalSectionController::class, 'publish'])->name('staff.cms.global-sections.publish');
            Route::post('/cms/schedules/{publicationSchedule}/cancel', [CmsScheduleController::class, 'cancel'])->name('staff.cms.schedules.cancel');
            Route::post('/cms/schedules/process-due', [CmsScheduleController::class, 'processDue'])->name('staff.cms.schedules.process');
            Route::post('/cms/articles/{article}/approve', [CmsArticleController::class, 'approve'])->name('staff.cms.articles.approve');
            Route::post('/cms/articles/{article}/publish', [CmsArticleController::class, 'publish'])->name('staff.cms.articles.publish');
        });

    Route::prefix('staff')
        ->middleware(['auth:sanctum', 'account.active', 'staff:promotions.manage'])
        ->group(function (): void {
            Route::get('/promotions/campaigns', [PromotionController::class, 'indexCampaigns'])->name('staff.promotions.campaigns.index');
            Route::get('/promotions/campaigns/{campaign}', [PromotionController::class, 'showCampaign'])->name('staff.promotions.campaigns.show');
            Route::post('/promotions/campaigns', [PromotionController::class, 'storeCampaign'])->name('staff.promotions.campaigns');
            Route::patch('/promotions/campaigns/{campaign}', [PromotionController::class, 'updateCampaign'])->name('staff.promotions.campaigns.update');
            Route::post('/promotions/campaigns/{campaign}/rules', [PromotionController::class, 'addRule'])->name('staff.promotions.rules');
            Route::post('/promotions/campaigns/{campaign}/submit', [PromotionController::class, 'submitCampaign'])->name('staff.promotions.submit');
            Route::post('/promotions/campaigns/{campaign}/activate', [PromotionController::class, 'activateCampaign'])->name('staff.promotions.activate');
            Route::post('/promotions/campaigns/{campaign}/pause', [PromotionController::class, 'pauseCampaign'])->name('staff.promotions.pause');
            Route::get('/promotions/coupons', [PromotionController::class, 'indexCoupons'])->name('staff.promotions.coupons.index');
            Route::post('/promotions/coupons', [PromotionController::class, 'storeCoupon'])->name('staff.promotions.coupons');
            Route::post('/promotions/coupons/bulk-status', [PromotionController::class, 'bulkCouponStatus'])->name('staff.promotions.coupons.bulk-status');
            Route::get('/promotions/coupons/{coupon}', [PromotionController::class, 'showCoupon'])->name('staff.promotions.coupons.show');
            Route::patch('/promotions/coupons/{coupon}', [PromotionController::class, 'updateCoupon'])->name('staff.promotions.coupons.update');
            Route::post('/promotions/coupons/{coupon}/toggle', [PromotionController::class, 'toggleCoupon'])->name('staff.promotions.coupons.toggle');
            Route::post('/promotions/reverse', [PromotionController::class, 'reverse'])->name('staff.promotions.reverse');
        });

    Route::prefix('staff')
        ->middleware(['auth:sanctum', 'account.active', 'staff:promotions.approve'])
        ->group(function (): void {
            Route::post('/promotions/campaigns/{campaign}/approve', [PromotionController::class, 'approveCampaign'])->name('staff.promotions.approve');
            Route::post('/promotions/coupons/{coupon}/approve', [PromotionController::class, 'approveCoupon'])->name('staff.promotions.coupons.approve');
        });

    Route::prefix('staff')
        ->middleware(['auth:sanctum', 'account.active', 'staff:loyalty.manage'])
        ->group(function (): void {
            Route::get('/rewards/config', [RewardsController::class, 'config'])->name('staff.rewards.config');
            Route::patch('/rewards/config', [RewardsController::class, 'updateConfig'])->name('staff.rewards.config.update');
            Route::get('/rewards/loyalty/accounts', [RewardsController::class, 'loyaltyAccounts'])->name('staff.loyalty.accounts');
            Route::get('/rewards/loyalty/accounts/{loyaltyAccount}/ledger', [RewardsController::class, 'loyaltyLedger'])->name('staff.loyalty.ledger');
            Route::get('/rewards/store-credit/accounts', [RewardsController::class, 'storeCreditAccounts'])->name('staff.store-credit.accounts');
            Route::post('/rewards/loyalty/earn', [RewardsController::class, 'earn'])->name('staff.loyalty.earn');
            Route::get('/rewards/gift-cards', [RewardsController::class, 'indexGiftCards'])->name('staff.gift-cards.index');
            Route::post('/rewards/gift-cards', [RewardsController::class, 'issueGiftCard'])->name('staff.gift-cards.issue');
            Route::get('/rewards/gift-cards/{giftCard}/ledger', [RewardsController::class, 'giftCardLedger'])->name('staff.gift-cards.ledger');
            Route::post('/rewards/gift-cards/{giftCard}/deactivate', [RewardsController::class, 'deactivateGiftCard'])->name('staff.gift-cards.deactivate');
            Route::post('/rewards/store-credit', [RewardsController::class, 'creditStore'])->name('staff.store-credit.credit');
            Route::get('/rewards/referrals', [RewardsController::class, 'indexReferrals'])->name('staff.referrals.index');
            Route::get('/rewards/abandoned-carts', [RewardsController::class, 'abandonedCarts'])->name('staff.abandoned-carts');
            Route::post('/rewards/abandoned-carts/{cart}/recovery', [RewardsController::class, 'markAbandonedCartRecovery'])->name('staff.abandoned-carts.recovery');
            Route::get('/rewards/abandoned-carts/settings', [AbandonedCartSettingsAdminController::class, 'show'])->name('staff.abandoned-carts.settings');
            Route::put('/rewards/abandoned-carts/settings', [AbandonedCartSettingsAdminController::class, 'update'])->name('staff.abandoned-carts.settings.update');
            Route::get('/rewards/abandoned-carts/sends', [AbandonedCartSettingsAdminController::class, 'sends'])->name('staff.abandoned-carts.sends');
        });

    /*
    |--------------------------------------------------------------------------
    | AI Intelligence Engine (Phase 19)
    |--------------------------------------------------------------------------
    */
    Route::prefix('ai')
        ->middleware(['throttle:ai'])
        ->name('ai.')
        ->group(function (): void {
            Route::post('/sessions', [AiAssistantController::class, 'startSession'])->name('sessions.start');
            Route::get('/sessions/{sessionToken}', [AiAssistantController::class, 'showSession'])->name('sessions.show');
            Route::post('/sessions/{sessionToken}/chat', [AiAssistantController::class, 'chat'])->name('sessions.chat');
            Route::post('/sessions/{sessionToken}/stream', [AiAssistantController::class, 'stream'])->name('sessions.stream');
            Route::post('/sessions/{sessionToken}/escalate', [AiAssistantController::class, 'escalate'])->name('sessions.escalate');
            Route::post('/sessions/{sessionToken}/close', [AiAssistantController::class, 'close'])->name('sessions.close');

            Route::get('/search', [AiSearchController::class, 'search'])->name('search');
            Route::post('/recommend', [AiSearchController::class, 'recommend'])->name('recommend');
            Route::post('/compare', [AiSearchController::class, 'compare'])->name('compare');
            Route::post('/advise', [AiSearchController::class, 'advise'])->name('advise');
            Route::post('/products/{productId}/ask', [AiSearchController::class, 'productQuestion'])->name('products.ask');
            Route::get('/visual-search/status', [PublicVisualSearchController::class, 'status'])
                ->name('visual-search.status');
            Route::post('/visual-search', [PublicVisualSearchController::class, 'search'])
                ->name('visual-search');
        });

    Route::prefix('staff/ai')
        ->middleware(['auth:sanctum', 'account.active', 'staff:ai.view'])
        ->group(function (): void {
            Route::get('/usage', [AiAdminController::class, 'usage'])->name('staff.ai.usage');
            Route::get('/usage/summary', [AiAdminController::class, 'usageSummary'])->name('staff.ai.usage.summary');
            Route::get('/config', [AiAdminController::class, 'configStatus'])->name('staff.ai.config');
            Route::get('/readiness', [AiAdminController::class, 'readiness'])->name('staff.ai.readiness');
            Route::patch('/config', [AiAdminController::class, 'updateConfig'])
                ->middleware('staff:ai.manage')
                ->name('staff.ai.config.update');
            Route::get('/evaluations', [AiAdminController::class, 'evaluations'])->name('staff.ai.evaluations.index');
            Route::get('/sessions', [AiAdminController::class, 'sessions'])->name('staff.ai.sessions.index');
            Route::get('/sessions/{session}', [AiAdminController::class, 'showSession'])->name('staff.ai.sessions.show');
            Route::get('/approvals', [AiAdminController::class, 'approvalQueue'])->name('staff.ai.approvals');
            Route::get('/catalog-drafts', [AiAdminController::class, 'catalogDrafts'])->name('staff.ai.catalog-drafts');
            Route::get('/search-intents', [AiAdminController::class, 'searchIntents'])->name('staff.ai.search-intents');
            Route::get('/incidents', [AiAdminController::class, 'incidents'])->name('staff.ai.incidents.index');
            Route::post('/incidents/{incident}', [AiAdminController::class, 'resolveIncident'])
                ->middleware('staff:ai.manage')
                ->name('staff.ai.incidents.resolve');
            Route::get('/recommendations/config', [AiAdminController::class, 'recommendationConfig'])->name('staff.ai.recommendations.config');
            Route::post('/evaluations', [AiAdminController::class, 'runEvaluation'])
                ->middleware('staff:ai.manage')
                ->name('staff.ai.evaluations');

            Route::get('/forecasts/meta', [AdminDemandForecastController::class, 'meta'])
                ->name('staff.ai.forecasts.meta');
            Route::get('/forecasts', [AdminDemandForecastController::class, 'index'])
                ->name('staff.ai.forecasts.index');
            Route::post('/forecasts/generate', [AdminDemandForecastController::class, 'generate'])
                ->middleware('staff:ai.manage')
                ->name('staff.ai.forecasts.generate');
        });

    Route::prefix('staff/reviews')
        ->middleware(['auth:sanctum', 'account.active', 'staff:catalog.manage'])
        ->group(function (): void {
            Route::get('/', [AdminReviewController::class, 'index'])->name('staff.reviews.index');
            Route::get('/analytics', [AdminReviewController::class, 'analytics'])->name('staff.reviews.analytics');
            Route::get('/{review}', [AdminReviewController::class, 'show'])->name('staff.reviews.show');
            Route::post('/{review}/moderate', [AdminReviewController::class, 'moderate'])->name('staff.reviews.moderate');
        });

    /*
    |--------------------------------------------------------------------------
    | CRM / Omnichannel (Phase 18)
    |--------------------------------------------------------------------------
    */
    Route::match(['get', 'post'], '/webhooks/channels/{channel}', ChannelWebhookController::class)
        ->middleware('throttle:60,1')
        ->name('webhooks.channels');

    Route::prefix('kb')->name('kb.')->group(function (): void {
        Route::get('/search', [KnowledgeBaseController::class, 'search'])->name('search');
        Route::get('/categories', [KnowledgeBaseController::class, 'categories'])->name('categories');
        Route::get('/articles/{slug}', [KnowledgeBaseController::class, 'show'])->name('articles.show');
    });

    Route::middleware(['auth:sanctum', 'account.active', 'customer'])->group(function (): void {
        Route::get('/me/account', [CustomerCrmController::class, 'myAccount'])->name('me.account.show');
        Route::patch('/me/account', [CustomerCrmController::class, 'updateMyAccount'])->name('me.account.update');
        Route::get('/me/addresses', [CustomerCrmController::class, 'myAddresses'])->name('me.addresses.index');
        Route::post('/me/addresses', [CustomerCrmController::class, 'storeMyAddress'])->name('me.addresses.store');
        Route::patch('/me/addresses/{address}', [CustomerCrmController::class, 'updateMyAddress'])->name('me.addresses.update');
        Route::delete('/me/addresses/{address}', [CustomerCrmController::class, 'deleteMyAddress'])->name('me.addresses.destroy');
    });

    Route::middleware(['auth:sanctum', 'account.active'])->group(function (): void {
        Route::get('/me/crm/profile', [CustomerCrmController::class, 'myProfile'])->name('me.crm.profile');
        Route::get('/me/crm/consents', [CustomerCrmController::class, 'myConsents'])->name('me.crm.consents');
        Route::post('/me/crm/consents', [CustomerCrmController::class, 'updateMyConsent'])->name('me.crm.consents.update');

        Route::post('/tickets', [TicketController::class, 'store'])->name('tickets.store');
        Route::get('/tickets', [TicketController::class, 'index'])->name('tickets.index');
        Route::get('/tickets/{ticket}', [TicketController::class, 'show'])->name('tickets.show');
        Route::post('/tickets/{ticket}/messages', [TicketController::class, 'reply'])->name('tickets.reply');

        Route::post('/conversations', [ConversationController::class, 'start'])->name('conversations.start');
        Route::get('/conversations/{conversation}', [ConversationController::class, 'show'])->name('conversations.show');
        Route::post('/conversations/{conversation}/messages', [ConversationController::class, 'sendMessage'])->name('conversations.messages');
    });

    Route::prefix('staff')
        ->middleware(['auth:sanctum', 'account.active', 'staff:tickets.manage'])
        ->group(function (): void {
            Route::get('/tickets', [TicketController::class, 'index'])->name('staff.tickets.index');
            Route::get('/tickets/{ticket}', [TicketController::class, 'show'])->name('staff.tickets.show');
            Route::post('/tickets/{ticket}/messages', [TicketController::class, 'reply'])->name('staff.tickets.reply');
            Route::post('/tickets/{ticket}/assign', [TicketController::class, 'assign'])->name('staff.tickets.assign');
            Route::post('/tickets/{ticket}/escalate', [TicketController::class, 'escalate'])->name('staff.tickets.escalate');
            Route::post('/tickets/{ticket}/resolve', [TicketController::class, 'resolve'])->name('staff.tickets.resolve');
            Route::post('/tickets/{ticket}/close', [TicketController::class, 'close'])->name('staff.tickets.close');

            Route::get('/conversations', [ConversationController::class, 'index'])->name('staff.conversations.index');
            Route::get('/conversations/{conversation}', [ConversationController::class, 'show'])->name('staff.conversations.show');
            Route::post('/conversations/{conversation}/messages', [ConversationController::class, 'sendMessage'])->name('staff.conversations.messages');
            Route::post('/conversations/{conversation}/assign', [ConversationController::class, 'assign'])->name('staff.conversations.assign');
            Route::post('/conversations/{conversation}/handoff', [ConversationController::class, 'handoff'])->name('staff.conversations.handoff');
            Route::post('/conversations/{conversation}/ai-mode', [ConversationController::class, 'setAiMode'])->name('staff.conversations.ai-mode');
            Route::post('/ai-suggestions/{suggestion}/approve', [ConversationController::class, 'approveSuggestion'])
                ->withoutMiddleware('staff:tickets.manage')
                ->middleware('staff:tickets.manage|ai.manage')
                ->name('staff.ai-suggestions.approve');
            Route::post('/ai-suggestions/{suggestion}/reject', [ConversationController::class, 'rejectSuggestion'])
                ->withoutMiddleware('staff:tickets.manage')
                ->middleware('staff:tickets.manage|ai.manage')
                ->name('staff.ai-suggestions.reject');

            Route::post('/kb/categories', [KnowledgeBaseController::class, 'storeCategory'])->name('staff.kb.categories');
            Route::post('/kb/articles', [KnowledgeBaseController::class, 'storeArticle'])->name('staff.kb.articles');
            Route::post('/kb/articles/{article}/publish', [KnowledgeBaseController::class, 'publish'])->name('staff.kb.publish');
        });

    Route::prefix('staff')
        ->middleware(['auth:sanctum', 'account.active', 'staff:crm.view'])
        ->group(function (): void {
            Route::get('/crm/customers', [CustomerCrmController::class, 'index'])->name('staff.crm.customers.index');
            Route::get('/crm/customers/summary', [CustomerCrmController::class, 'summary'])->name('staff.crm.customers.summary');
            Route::get('/crm/customers/export', [CustomerCrmController::class, 'export'])->name('staff.crm.customers.export');
            Route::get('/crm/customers/{user}/360', [CustomerCrmController::class, 'show360'])->name('staff.crm.360');
            Route::get('/crm/customers/{user}/consents', [CustomerCrmController::class, 'consents'])->name('staff.crm.consents');
            Route::get('/crm/channels/readiness', CrmChannelReadinessController::class)
                ->name('staff.crm.channels.readiness');

            Route::get('/crm/campaigns', [CrmCampaignController::class, 'index'])->name('staff.crm.campaigns.index');
            Route::get('/crm/campaigns/{campaign}', [CrmCampaignController::class, 'show'])->name('staff.crm.campaigns.show');
            Route::get('/crm/campaigns/{campaign}/preview', [CrmCampaignController::class, 'preview'])->name('staff.crm.campaigns.preview');
            Route::get('/crm/campaigns/{campaign}/readiness', [CrmCampaignController::class, 'readiness'])->name('staff.crm.campaigns.readiness');
            Route::get('/crm/campaigns/{campaign}/report', [CrmCampaignController::class, 'report'])->name('staff.crm.campaigns.report');
        });

    Route::prefix('staff')
        ->middleware(['auth:sanctum', 'account.active', 'staff:crm.manage'])
        ->group(function (): void {
            Route::patch('/crm/customers/{user}/profile', [CustomerCrmController::class, 'updateProfile'])->name('staff.crm.profile');
            Route::post('/crm/customers/{user}/lifecycle', [CustomerCrmController::class, 'setLifecycle'])->name('staff.crm.lifecycle');
            Route::post('/crm/customers/{user}/status', [CustomerCrmController::class, 'setAccountStatus'])->name('staff.crm.status');
            Route::post('/crm/customers/{user}/notes', [CustomerCrmController::class, 'addNote'])->name('staff.crm.notes.store');
            Route::post('/crm/customers/{user}/addresses', [CustomerCrmController::class, 'storeAddress'])->name('staff.crm.addresses.store');
            Route::patch('/crm/customers/{user}/addresses/{address}', [CustomerCrmController::class, 'updateAddress'])->name('staff.crm.addresses.update');
            Route::delete('/crm/customers/{user}/addresses/{address}', [CustomerCrmController::class, 'deleteAddress'])->name('staff.crm.addresses.delete');
            Route::post('/crm/customers/{user}/consents', [CustomerCrmController::class, 'recordConsent'])->name('staff.crm.consents.record');

            Route::get('/crm/segments', [SegmentController::class, 'index'])->name('staff.crm.segments.index');
            Route::post('/crm/segments', [SegmentController::class, 'store'])->name('staff.crm.segments.store');
            Route::post('/crm/segments/{segment}/evaluate', [SegmentController::class, 'evaluate'])->name('staff.crm.segments.evaluate');
            Route::post('/crm/segments/{segment}/members', [SegmentController::class, 'addMember'])->name('staff.crm.segments.members');

            Route::post('/crm/campaigns', [CrmCampaignController::class, 'store'])->name('staff.crm.campaigns.store');
            Route::post('/crm/campaigns/{campaign}/schedule', [CrmCampaignController::class, 'schedule'])->name('staff.crm.campaigns.schedule');
            Route::post('/crm/campaigns/{campaign}/activate', [CrmCampaignController::class, 'activate'])->name('staff.crm.campaigns.activate');
            Route::post('/crm/campaigns/{campaign}/pause', [CrmCampaignController::class, 'pause'])->name('staff.crm.campaigns.pause');
            Route::post('/crm/campaigns/{campaign}/resume', [CrmCampaignController::class, 'resume'])->name('staff.crm.campaigns.resume');
        });

    // Signed unsubscribe — no auth; consent audit + suppression (CRM-CAMP-1).
    Route::get('/crm/campaigns/unsubscribe', CrmCampaignUnsubscribeController::class)
        ->middleware('throttle:30,1')
        ->name('campaigns.unsubscribe');

    /*
    |--------------------------------------------------------------------------
    | B2B / Quotation / POS (Phase 21)
    |--------------------------------------------------------------------------
    | Single-vendor corporate purchasing + physical retail.
    | Reuses catalog, inventory, orders, payments — no separate ledgers.
    */
    Route::prefix('staff/b2b')
        ->middleware(['auth:sanctum', 'account.active', 'staff:b2b.view'])
        ->group(function (): void {
            Route::get('/companies', [CompanyController::class, 'index'])->name('staff.b2b.companies.index');
            Route::get('/companies/{company}', [CompanyController::class, 'show'])->name('staff.b2b.companies.show');
            Route::get('/rfqs', [RfqController::class, 'index'])->name('staff.b2b.rfqs.index');
            Route::get('/rfqs/{rfq}', [RfqController::class, 'show'])->name('staff.b2b.rfqs.show');
            Route::get('/quotations', [QuotationController::class, 'index'])->name('staff.b2b.quotations.index');
            Route::get('/quotations/{quotation}', [QuotationController::class, 'show'])->name('staff.b2b.quotations.show');
            Route::get('/companies/{company}/pricing/resolve', [PricingController::class, 'resolve'])->name('staff.b2b.pricing.resolve');
        });

    Route::prefix('staff/b2b')
        ->middleware(['auth:sanctum', 'account.active', 'staff:b2b.manage'])
        ->group(function (): void {
            Route::post('/companies', [CompanyController::class, 'store'])->name('staff.b2b.companies.store');
            Route::patch('/companies/{company}', [CompanyController::class, 'update'])->name('staff.b2b.companies.update');
            Route::post('/companies/{company}/contacts', [CompanyController::class, 'addContact'])->name('staff.b2b.companies.contacts');
            Route::post('/price-lists', [PricingController::class, 'storePriceList'])->name('staff.b2b.price-lists.store');
            Route::post('/price-lists/{priceList}/items', [PricingController::class, 'upsertItem'])->name('staff.b2b.price-lists.items');
            Route::post('/companies/{company}/contracts', [PricingController::class, 'storeContract'])->name('staff.b2b.contracts.store');
            Route::post('/rfqs', [RfqController::class, 'store'])->name('staff.b2b.rfqs.store');
            Route::post('/rfqs/{rfq}/assign', [RfqController::class, 'assign'])->name('staff.b2b.rfqs.assign');
            Route::post('/rfqs/{rfq}/quotations', [QuotationController::class, 'build'])->name('staff.b2b.quotations.build');
            Route::post('/quotations/{quotation}/revise', [QuotationController::class, 'revise'])->name('staff.b2b.quotations.revise');
            Route::post('/quotations/{quotation}/submit', [QuotationController::class, 'submit'])->name('staff.b2b.quotations.submit');
            Route::post('/quotations/{quotation}/send', [QuotationController::class, 'send'])->name('staff.b2b.quotations.send');
            Route::post('/quotations/{quotation}/accept', [QuotationController::class, 'accept'])->name('staff.b2b.quotations.accept');
            Route::post('/quotations/{quotation}/convert', [QuotationController::class, 'convert'])->name('staff.b2b.quotations.convert');
        });

    Route::prefix('staff/b2b')
        ->middleware(['auth:sanctum', 'account.active', 'staff:b2b.quote_approve'])
        ->group(function (): void {
            Route::post('/quotations/{quotation}/approve', [QuotationController::class, 'approve'])->name('staff.b2b.quotations.approve');
        });

    Route::prefix('staff/finance')
        ->middleware(['auth:sanctum', 'account.active', 'staff:finance.credit'])
        ->group(function (): void {
            Route::post('/companies/{company}/credit-limit', [CompanyController::class, 'setCreditLimit'])
                ->name('staff.finance.credit-limit');
        });

    /*
    |--------------------------------------------------------------------------
    | Finance, Reconciliation & Analytics (Phase 22)
    |--------------------------------------------------------------------------
    */
    Route::prefix('staff/finance')
        ->middleware(['auth:sanctum', 'account.active', 'staff:finance.view'])
        ->group(function (): void {
            Route::get('/reports/payments', [FinanceReportController::class, 'payments'])->name('staff.finance.reports.payments');
            Route::get('/reports/liabilities', [FinanceReportController::class, 'liabilities'])->name('staff.finance.reports.liabilities');
            Route::get('/reports/profitability', [FinanceReportController::class, 'profitability'])->name('staff.finance.reports.profitability');
            Route::get('/reports/receivables', [FinanceReportController::class, 'receivables'])->name('staff.finance.reports.receivables');
            Route::get('/transactions', [FinanceReportController::class, 'paymentTransactions'])->name('staff.finance.transactions');
            Route::get('/transactions/{paymentTransaction}', [FinanceReportController::class, 'showTransaction'])->name('staff.finance.transactions.show');
            Route::get('/settlements', [FinanceReportController::class, 'settlements'])->name('staff.finance.settlements');
            Route::get('/settlements/{paymentSettlement}', [FinanceReportController::class, 'showSettlement'])->name('staff.finance.settlements.show');
            Route::get('/credit-notes', [FinanceOpsController::class, 'listCreditNotes'])->name('staff.finance.credit-notes.index');
            Route::get('/receivables', [FinanceOpsController::class, 'listReceivables'])->name('staff.finance.receivables.index');
            Route::get('/chargebacks', [FinanceOpsController::class, 'listChargebacks'])->name('staff.finance.chargebacks.index');
            Route::get('/chargebacks/{chargeback}', [FinanceOpsController::class, 'showChargeback'])->name('staff.finance.chargebacks.show');
            Route::get('/invoices', [FinanceOpsController::class, 'listInvoices'])->name('staff.finance.invoices.index');
            Route::get('/invoices/{invoice}', [FinanceOpsController::class, 'showInvoice'])->name('staff.finance.invoices.show');
            Route::get('/refunds', [FinanceOpsController::class, 'listRefunds'])->name('staff.finance.refunds.index');
            Route::get('/refunds/{refund}', [FinanceOpsController::class, 'showRefund'])->name('staff.finance.refunds.show');
            Route::get('/periods', [FinanceOpsController::class, 'listPeriods'])->name('staff.finance.periods.index');
            Route::get('/exports', [FinanceOpsController::class, 'listExports'])->name('staff.finance.exports.index');
            Route::get('/bank-imports', [ReconciliationController::class, 'bankImports'])->name('staff.finance.bank-imports');
            Route::get('/bank-imports/{import}', [ReconciliationController::class, 'showBankImport'])->name('staff.finance.bank-imports.show');
            Route::get('/cod-remittances', [ReconciliationController::class, 'codRemittances'])->name('staff.finance.cod-remittances');
            Route::get('/cod-remittances/{remittance}', [ReconciliationController::class, 'showCodRemittance'])->name('staff.finance.cod-remittances.show');
            Route::get('/reconciliation-records', [ReconciliationController::class, 'reconciliationRecords'])->name('staff.finance.reconciliation-records');
            Route::get('/exceptions', [ReconciliationController::class, 'exceptions'])->name('staff.finance.exceptions.index');
        });

    Route::prefix('staff/finance')
        ->middleware(['auth:sanctum', 'account.active', 'staff:finance.reconcile'])
        ->group(function (): void {
            Route::post('/settlements/import', [ReconciliationController::class, 'importSettlement'])->name('staff.finance.settlements.import');
            Route::post('/bank-statements/import', [ReconciliationController::class, 'importBankStatement'])->name('staff.finance.bank.import');
            Route::post('/bank-statements/{import}/match', [ReconciliationController::class, 'matchBank'])->name('staff.finance.bank.match');
            Route::post('/cod-remittances/{remittance}/reconcile', [ReconciliationController::class, 'reconcileCod'])->name('staff.finance.cod.reconcile');
            Route::post('/pos-shifts/{shift}/reconcile', [ReconciliationController::class, 'reconcilePosShift'])->name('staff.finance.pos.reconcile');
            Route::post('/exceptions/{exception}/investigate', [ReconciliationController::class, 'investigate'])->name('staff.finance.exceptions.investigate');
            Route::post('/exceptions/{exception}/resolve', [ReconciliationController::class, 'resolveException'])->name('staff.finance.exceptions.resolve');
        });

    Route::prefix('staff/finance')
        ->middleware(['auth:sanctum', 'account.active', 'staff:finance.manage'])
        ->group(function (): void {
            Route::post('/credit-notes', [FinanceOpsController::class, 'createCreditNote'])->name('staff.finance.credit-notes.store');
            Route::post('/credit-notes/{creditNote}/issue', [FinanceOpsController::class, 'issueCreditNote'])->name('staff.finance.credit-notes.issue');
            Route::post('/receivables/{receivable}/payments', [FinanceOpsController::class, 'receivablePayment'])->name('staff.finance.receivables.pay');
            Route::post('/receivables/{receivable}/write-off-request', [FinanceOpsController::class, 'requestWriteOff'])->name('staff.finance.receivables.writeoff.request');
            Route::post('/receivables/{receivable}/write-off', [FinanceOpsController::class, 'writeOff'])->name('staff.finance.receivables.writeoff');
            Route::post('/chargebacks', [FinanceOpsController::class, 'openChargeback'])->name('staff.finance.chargebacks.store');
            Route::post('/chargebacks/{chargeback}/resolve', [FinanceOpsController::class, 'resolveChargeback'])->name('staff.finance.chargebacks.resolve');
            Route::post('/periods/close-request', [FinanceOpsController::class, 'requestPeriodClose'])->name('staff.finance.periods.close-request');
            // PAY-1D — authorized refund initiation (RefundService; no mark-paid)
            Route::post('/orders/{orderNumber}/refunds', [FinanceOpsController::class, 'initiateOrderRefund'])
                ->name('staff.finance.orders.refunds');
        });

    Route::prefix('staff/finance')
        ->middleware(['auth:sanctum', 'account.active', 'staff:finance.view'])
        ->group(function (): void {
            Route::get('/approvals', [FinanceOpsController::class, 'listApprovals'])->name('staff.finance.approvals.index');
        });

    Route::prefix('staff/finance')
        ->middleware(['auth:sanctum', 'account.active', 'staff:finance.approve'])
        ->group(function (): void {
            Route::post('/approvals/{approval}/decide', [FinanceOpsController::class, 'decideApproval'])->name('staff.finance.approvals.decide');
        });

    Route::prefix('staff/finance')
        ->middleware(['auth:sanctum', 'account.active', 'staff:finance.period_close'])
        ->group(function (): void {
            Route::post('/periods/{period}/close', [FinanceOpsController::class, 'closePeriod'])->name('staff.finance.periods.close');
        });

    Route::prefix('staff/finance')
        ->middleware(['auth:sanctum', 'account.active', 'staff:finance.export'])
        ->group(function (): void {
            Route::post('/exports', [FinanceOpsController::class, 'export'])->name('staff.finance.exports.store');
            Route::get('/exports/{export}', [FinanceOpsController::class, 'showExport'])->name('staff.finance.exports.show');
        });

    Route::prefix('staff/analytics')
        ->middleware(['auth:sanctum', 'account.active', 'staff:analytics.view'])
        ->group(function (): void {
            Route::get('/definitions', [AnalyticsController::class, 'definitions'])->name('staff.analytics.definitions');
            Route::get('/dashboard', [AnalyticsController::class, 'dashboard'])->name('staff.analytics.dashboard');
            Route::get('/campaigns', [AnalyticsController::class, 'campaigns'])->name('staff.analytics.campaigns');
            Route::get('/rollups', [AnalyticsController::class, 'rollups'])->name('staff.analytics.rollups');
            Route::get('/job-runs', [AnalyticsController::class, 'jobRuns'])->name('staff.analytics.job-runs');
        });

    Route::prefix('staff/analytics')
        ->middleware(['auth:sanctum', 'account.active', 'staff:analytics.export'])
        ->group(function (): void {
            Route::post('/rollups/run', [AnalyticsController::class, 'runRollup'])->name('staff.analytics.rollups.run');
            Route::get('/export.csv', [AnalyticsController::class, 'exportCsv'])->name('staff.analytics.export');
        });

    Route::prefix('staff/pos')
        ->middleware(['auth:sanctum', 'account.active', 'staff:pos.operate'])
        ->group(function (): void {
            Route::get('/hardware/readiness', [PosHardwareController::class, 'readiness'])
                ->name('staff.pos.hardware.readiness');
            Route::post('/hardware/cash-drawer/simulate', [PosHardwareController::class, 'simulateDrawer'])
                ->name('staff.pos.hardware.drawer.simulate');
            Route::get('/registers', [PosRegisterController::class, 'index'])->name('staff.pos.registers.index');
            Route::get('/shifts', [PosRegisterController::class, 'listShifts'])->name('staff.pos.shifts.index');
            Route::get('/sales', [PosRegisterController::class, 'listSales'])->name('staff.pos.sales.index');
            Route::post('/registers/{register}/shifts', [PosRegisterController::class, 'openShift'])->name('staff.pos.shifts.open');
            Route::get('/shifts/{shift}', [PosRegisterController::class, 'showShift'])->name('staff.pos.shifts.show');
            Route::post('/shifts/{shift}/close', [PosRegisterController::class, 'closeShift'])->name('staff.pos.shifts.close');
            Route::post('/shifts/{shift}/carts', [PosCartController::class, 'open'])->name('staff.pos.carts.open');
            Route::get('/shifts/{shift}/lookup', [PosCartController::class, 'lookup'])->name('staff.pos.lookup');
            Route::get('/shifts/{shift}/products', [PosCartController::class, 'products'])->name('staff.pos.products.index');
            Route::get('/shifts/{shift}/products/{product}', [PosCartController::class, 'product'])->name('staff.pos.products.show');
            Route::get('/catalog-filters', [PosCartController::class, 'filters'])->name('staff.pos.catalog-filters');
            Route::get('/payment-methods', [PosCartController::class, 'paymentMethods'])->name('staff.pos.payment-methods');
            Route::get('/customers', [PosCartController::class, 'customers'])->name('staff.pos.customers.search');
            Route::get('/registers/{register}/held-carts', [PosCartController::class, 'heldCarts'])->name('staff.pos.carts.held');
            Route::get('/carts/{cart}', [PosCartController::class, 'show'])->name('staff.pos.carts.show');
            Route::delete('/carts/{cart}', [PosCartController::class, 'void'])->name('staff.pos.carts.void');
            Route::post('/carts/{cart}/lines', [PosCartController::class, 'addLine'])->name('staff.pos.carts.lines');
            Route::delete('/carts/{cart}/lines', [PosCartController::class, 'clear'])->name('staff.pos.carts.clear');
            Route::patch('/carts/{cart}/lines/{line}', [PosCartController::class, 'updateLine'])->scopeBindings()->name('staff.pos.carts.lines.update');
            Route::delete('/carts/{cart}/lines/{line}', [PosCartController::class, 'removeLine'])->scopeBindings()->name('staff.pos.carts.lines.remove');
            Route::put('/carts/{cart}/customer', [PosCartController::class, 'setCustomer'])->name('staff.pos.carts.customer');
            Route::post('/carts/{cart}/coupon', [PosCartController::class, 'applyCoupon'])->name('staff.pos.carts.coupon.apply');
            Route::delete('/carts/{cart}/coupon', [PosCartController::class, 'removeCoupon'])->name('staff.pos.carts.coupon.remove');
            Route::post('/carts/{cart}/manual-discount', [PosCartController::class, 'applyManualDiscount'])->name('staff.pos.carts.manual-discount.apply');
            Route::delete('/carts/{cart}/manual-discount', [PosCartController::class, 'removeManualDiscount'])->name('staff.pos.carts.manual-discount.remove');
            Route::post('/carts/{cart}/hold', [PosCartController::class, 'hold'])->name('staff.pos.carts.hold');
            Route::post('/carts/{cart}/resume', [PosCartController::class, 'resume'])->name('staff.pos.carts.resume');
            Route::post('/carts/{cart}/checkout', [PosCartController::class, 'checkout'])->name('staff.pos.carts.checkout');
            Route::get('/sales/{sale}', [PosSaleController::class, 'show'])->name('staff.pos.sales.show');
            Route::get('/sales/{sale}/receipt', [PosSaleController::class, 'receipt'])->name('staff.pos.sales.receipt');
            Route::get('/sales/{sale}/return-eligibility', [PosSaleController::class, 'returnEligibility'])->name('staff.pos.sales.return-eligibility');
            Route::post('/offline/sync', [PosSaleController::class, 'syncOffline'])->name('staff.pos.offline.sync');
        });

    Route::prefix('staff/pos')
        ->middleware(['auth:sanctum', 'account.active', 'staff:pos.manage'])
        ->group(function (): void {
            Route::post('/registers', [PosRegisterController::class, 'store'])->name('staff.pos.registers.store');
            // Refunds move cash out of the till — manager authorization required.
            Route::post('/sales/{sale}/returns', [PosSaleController::class, 'processReturn'])->name('staff.pos.sales.returns');
        });

    Route::post('/staff/invitations/accept', [StaffUserController::class, 'acceptInvitation'])
        ->middleware('throttle:auth')
        ->name('api.v1.staff.invitations.accept');

    /*
    |--------------------------------------------------------------------------
    | Staff governance — users, RBAC, security, audit, integrations, settings
    |--------------------------------------------------------------------------
    */
    Route::prefix('staff')
        ->middleware(['auth:sanctum', 'account.active'])
        ->group(function (): void {
            Route::middleware('staff:users.view')->group(function (): void {
                Route::get('/users', [StaffUserController::class, 'index'])->name('staff.users.index');
                Route::get('/users/{user}', [StaffUserController::class, 'show'])->name('staff.users.show');
                Route::get('/invitations', [StaffUserController::class, 'listInvitations'])->name('staff.invitations.index');
                Route::get('/departments', [StaffUserController::class, 'departments'])->name('staff.departments.index');
                Route::get('/teams', [StaffUserController::class, 'teams'])->name('staff.teams.index');
            });

            Route::middleware('staff:users.suspend')->group(function (): void {
                Route::post('/invitations', [StaffUserController::class, 'invite'])->name('staff.invitations.store');
                Route::post('/invitations/{invitation}/revoke', [StaffUserController::class, 'revokeInvitation'])->name('staff.invitations.revoke');
                Route::patch('/users/{user}', [StaffUserController::class, 'update'])->name('staff.users.update');
                Route::post('/users/{user}/suspend', [StaffUserController::class, 'suspend'])->name('staff.users.suspend');
                Route::post('/users/{user}/activate', [StaffUserController::class, 'activate'])->name('staff.users.activate');
            });

            Route::middleware('staff:users.view')->group(function (): void {
                Route::get('/rbac/roles', [RbacAdminController::class, 'roles'])->name('staff.rbac.roles');
                Route::get('/rbac/permissions', [RbacAdminController::class, 'permissions'])->name('staff.rbac.permissions');
                Route::get('/rbac/matrix', [RbacAdminController::class, 'matrix'])->name('staff.rbac.matrix');
                Route::post('/rbac/preview', [RbacAdminController::class, 'preview'])->name('staff.rbac.preview');
                Route::get('/rbac/separation-of-duties', [RbacAdminController::class, 'separationOfDuties'])->name('staff.rbac.sod');
                Route::get('/rbac/access-reviews', [RbacAdminController::class, 'accessReviews'])->name('staff.rbac.reviews');
                Route::get('/approval-policies', [ApprovalGovernanceController::class, 'policies'])->name('staff.approval-policies.index');
            });

            Route::middleware('staff:settings.manage')->group(function (): void {
                Route::post('/departments', [StaffUserController::class, 'storeDepartment'])->name('staff.departments.store');
                Route::post('/teams', [StaffUserController::class, 'storeTeam'])->name('staff.teams.store');

                Route::post('/rbac/roles', [RbacAdminController::class, 'storeRole'])->name('staff.rbac.roles.store');
                Route::patch('/rbac/roles/{role}', [RbacAdminController::class, 'updateRole'])->name('staff.rbac.roles.update');
                Route::delete('/rbac/roles/{role}', [RbacAdminController::class, 'destroyRole'])->name('staff.rbac.roles.destroy');
                Route::post('/approval-policies', [ApprovalGovernanceController::class, 'storePolicy'])->name('staff.approval-policies.store');

                Route::get('/settings', [SettingsAdminController::class, 'index'])->name('staff.settings.index');
                Route::put('/settings', [SettingsAdminController::class, 'upsert'])->name('staff.settings.upsert');

                // SHIP-1D — admin shipping zones / rates / method toggles
                Route::get('/shipping/settings', [ShippingSettingsAdminController::class, 'overview'])
                    ->name('staff.shipping.settings');
                Route::get('/shipping/readiness', [ShippingSettingsAdminController::class, 'readiness'])
                    ->name('staff.shipping.readiness');
                Route::put('/shipping/methods', [ShippingSettingsAdminController::class, 'upsertMethod'])
                    ->name('staff.shipping.methods.upsert');
                Route::post('/shipping/zones', [ShippingSettingsAdminController::class, 'storeZone'])
                    ->name('staff.shipping.zones.store');
                Route::patch('/shipping/zones/{zone}', [ShippingSettingsAdminController::class, 'updateZone'])
                    ->name('staff.shipping.zones.update');
                Route::delete('/shipping/zones/{zone}', [ShippingSettingsAdminController::class, 'destroyZone'])
                    ->name('staff.shipping.zones.destroy');
                Route::put('/shipping/zones/{zone}/rates', [ShippingSettingsAdminController::class, 'syncRates'])
                    ->name('staff.shipping.zones.rates');
                Route::post('/shipping/quote-preview', [ShippingSettingsAdminController::class, 'preview'])
                    ->name('staff.shipping.quote-preview');

                // PAY-1D — admin payment method toggles (no secrets)
                Route::get('/payments/settings', [PaymentSettingsAdminController::class, 'show'])
                    ->name('staff.payments.settings');
                Route::get('/payments/readiness', [PaymentSettingsAdminController::class, 'readiness'])
                    ->name('staff.payments.readiness');
                Route::put('/payments/settings', [PaymentSettingsAdminController::class, 'update'])
                    ->name('staff.payments.settings.update');

                // TRACK-1 — GA4 / Meta readiness (no secrets)
                Route::get('/tracking/settings', [TrackingSettingsAdminController::class, 'show'])
                    ->name('staff.tracking.settings');
                Route::put('/tracking/settings', [TrackingSettingsAdminController::class, 'update'])
                    ->name('staff.tracking.settings.update');
                Route::get('/tracking/delivery-logs', [TrackingSettingsAdminController::class, 'deliveryLogs'])
                    ->name('staff.tracking.delivery-logs');

                // FX-1 — multi-currency readiness (no secrets; mock refresh only)
                Route::get('/fx/settings', [AdminFxController::class, 'show'])
                    ->name('staff.fx.settings');
                Route::post('/fx/rates/refresh', [AdminFxController::class, 'refresh'])
                    ->name('staff.fx.rates.refresh');
                Route::get('/feature-flags', [SettingsAdminController::class, 'flags'])->name('staff.flags.index');
                Route::patch('/feature-flags/{flag}', [SettingsAdminController::class, 'updateFlag'])->name('staff.flags.update');
                Route::get('/notification-templates', [SettingsAdminController::class, 'templates'])->name('staff.templates.index');
                Route::put('/notification-templates', [SettingsAdminController::class, 'upsertTemplate'])->name('staff.templates.upsert');
                Route::get('/notification-logs', [SettingsAdminController::class, 'notificationLogs'])->name('staff.notifications.logs');
                Route::get('/retention-policies', [SettingsAdminController::class, 'retention'])->name('staff.retention.index');
                Route::put('/retention-policies', [SettingsAdminController::class, 'upsertRetention'])->name('staff.retention.upsert');
                Route::get('/privacy', [SettingsAdminController::class, 'privacy'])->name('staff.privacy');
                Route::get('/config-revisions', [SettingsAdminController::class, 'revisions'])->name('staff.config-revisions.index');
                Route::post('/config-revisions/{revision}/rollback', [SettingsAdminController::class, 'rollback'])->name('staff.config-revisions.rollback');
                Route::get('/system-health', [SettingsAdminController::class, 'health'])->name('staff.system-health');
                Route::get('/mail/readiness', MailReadinessController::class)
                    ->name('staff.mail.readiness');
                Route::get('/infra/readiness', InfraReadinessController::class)
                    ->name('staff.infra.readiness');
                Route::get('/infra/staging-readiness', [InfraReadinessController::class, 'staging'])
                    ->name('staff.infra.staging-readiness');

                Route::get('/api-credentials', [IntegrationAdminController::class, 'credentials'])->name('staff.api-credentials.index');
                Route::post('/api-credentials', [IntegrationAdminController::class, 'createCredential'])->name('staff.api-credentials.store');
                Route::post('/api-credentials/{credential}/rotate', [IntegrationAdminController::class, 'rotateCredential'])->name('staff.api-credentials.rotate');
                Route::post('/api-credentials/{credential}/revoke', [IntegrationAdminController::class, 'revokeCredential'])->name('staff.api-credentials.revoke');
                Route::get('/webhooks', [IntegrationAdminController::class, 'webhooks'])->name('staff.webhooks.index');
                Route::post('/webhooks', [IntegrationAdminController::class, 'storeWebhook'])->name('staff.webhooks.store');
                Route::patch('/webhooks/{webhook}', [IntegrationAdminController::class, 'updateWebhook'])->name('staff.webhooks.update');
                Route::post('/webhooks/{webhook}/rotate-secret', [IntegrationAdminController::class, 'rotateWebhookSecret'])->name('staff.webhooks.rotate-secret');
                Route::delete('/webhooks/{webhook}', [IntegrationAdminController::class, 'destroyWebhook'])->name('staff.webhooks.destroy');
                Route::get('/webhook-deliveries', [IntegrationAdminController::class, 'deliveries'])->name('staff.webhook-deliveries.index');
                Route::post('/webhook-deliveries/{delivery}/retry', [IntegrationAdminController::class, 'retryDelivery'])->name('staff.webhook-deliveries.retry');
                Route::get('/integration-events', [IntegrationAdminController::class, 'integrationEvents'])->name('staff.integration-events.index');
            });

            Route::middleware('staff:admin.access')->group(function (): void {
                Route::get('/notifications/my', [SettingsAdminController::class, 'staffNotifications'])->name('staff.notifications.my');
                Route::get('/approvals/queue', [ApprovalGovernanceController::class, 'queue'])->name('staff.approvals.queue');
                Route::post('/approvals/{approval}/decide', [ApprovalGovernanceController::class, 'decide'])->name('staff.approvals.decide');
            });

            Route::middleware('staff:security.view')->group(function (): void {
                Route::get('/security/events', [SecurityAdminController::class, 'events'])->name('staff.security.events');
                Route::get('/security/sessions', [SecurityAdminController::class, 'sessions'])->name('staff.security.sessions');
                Route::get('/security/devices', [SecurityAdminController::class, 'devices'])->name('staff.security.devices');
            });

            Route::middleware('staff:security.manage')->group(function (): void {
                Route::post('/security/events/{event}/review', [SecurityAdminController::class, 'reviewEvent'])->name('staff.security.events.review');
                Route::post('/security/users/{user}/revoke-sessions', [SecurityAdminController::class, 'revokeSessions'])->name('staff.security.sessions.revoke');
            });

            Route::get('/security/mfa', [SecurityAdminController::class, 'mfaStatus'])->name('staff.security.mfa.status');
            Route::post('/security/mfa/enroll', [SecurityAdminController::class, 'enrollMfa'])->name('staff.security.mfa.enroll');
            Route::post('/security/mfa/{factor}/confirm', [SecurityAdminController::class, 'confirmMfa'])->name('staff.security.mfa.confirm');
            Route::post('/security/devices/ping', [SecurityAdminController::class, 'recordLoginDevice'])->name('staff.security.devices.ping');
            Route::post('/security/devices/{device}/revoke', [SecurityAdminController::class, 'revokeDevice'])->name('staff.security.devices.revoke');

            Route::middleware('staff:audit.view')->group(function (): void {
                Route::get('/audit-events', [AuditAdminController::class, 'index'])->name('staff.audit.index');
                Route::get('/audit-events/{auditEvent}', [AuditAdminController::class, 'show'])->name('staff.audit.show');
            });
        });
});
