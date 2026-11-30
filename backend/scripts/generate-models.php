<?php

$models = [
    'Role', 'Permission', 'Team', 'CustomerProfile', 'Address', 'ConsentRecord',
    'Category', 'Brand', 'Attribute', 'AttributeOption', 'Product', 'ProductVariant', 'ProductMedia', 'ProductSpecification', 'ProductAttributeValue',
    'Warehouse', 'WarehouseBin', 'InventoryBalance', 'InventoryReservation', 'InventoryMovement', 'StockTransfer', 'StockTransferLine',
    'Supplier', 'PurchaseOrder', 'PurchaseOrderLine', 'GoodsReceipt', 'GoodsReceiptLine',
    'Cart', 'CartItem', 'CheckoutSession',
    'Order', 'OrderItem', 'OrderStatusHistory',
    'PaymentAttempt', 'PaymentTransaction', 'PaymentSettlement',
    'Shipment', 'ShipmentPackage', 'ShipmentItem', 'TrackingEvent',
    'ProductReturn', 'ReturnItem', 'ReturnInspection', 'Refund',
    'Campaign', 'PromotionRule', 'Coupon', 'CouponRedemption',
    'Wishlist', 'WishlistItem', 'ComparisonList', 'ComparisonItem', 'RecentlyViewed',
    'Review', 'ReviewModerationEvent',
    'SupportTicket', 'TicketMessage', 'CrmConversation', 'CrmMessageEvent',
    'AiSession', 'AiMessage', 'AiRecommendation', 'AiRecommendationApproval',
    'CmsPage', 'CmsSection', 'CmsArticle', 'CmsRevision',
    'LoyaltyAccount', 'LoyaltyLedgerEntry', 'Referral', 'GiftCard', 'StoreCreditAccount', 'StoreCreditLedgerEntry',
    'Company', 'CompanyContact', 'Rfq', 'RfqLine', 'RfqAttachment', 'Quotation', 'QuotationLine',
    'PosRegister', 'PosShift', 'PosSale',
    'Invoice', 'InvoiceLine', 'Receivable', 'ReconciliationRecord',
    'AuditEvent', 'ApprovalRequest', 'IntegrationEvent',
    'Setting', 'FeatureFlag', 'NotificationTemplate', 'Webhook', 'WebhookDelivery',
];

$tableMap = [
    'ProductReturn' => 'returns',
    'LoyaltyLedgerEntry' => 'loyalty_ledger',
    'StoreCreditLedgerEntry' => 'store_credit_ledger',
    'Attribute' => 'attributes',
];

$dir = dirname(__DIR__).'/app/Models';
$count = 0;

foreach ($models as $m) {
    $path = "{$dir}/{$m}.php";
    if (file_exists($path)) {
        continue;
    }

    $tableLine = '';
    if (isset($tableMap[$m])) {
        $tableLine = "\n    protected \$table = '{$tableMap[$m]}';\n";
    }

    $soft = in_array($m, [
        'Address', 'Category', 'Brand', 'Product', 'ProductVariant', 'Supplier',
        'Cart', 'Campaign', 'Review', 'CmsPage', 'CmsArticle', 'Company',
    ], true);

    $uses = "use Illuminate\\Database\\Eloquent\\Factories\\HasFactory;\nuse Illuminate\\Database\\Eloquent\\Model;";
    $traits = '    use HasFactory;';
    if ($soft) {
        $uses .= "\nuse Illuminate\\Database\\Eloquent\\SoftDeletes;";
        $traits .= "\n    use SoftDeletes;";
    }

    $content = <<<PHP
<?php

namespace App\Models;

{$uses}

class {$m} extends Model
{
{$traits}
{$tableLine}
    protected \$guarded = ['id'];
}

PHP;
    file_put_contents($path, $content);
    $count++;
}

echo "Wrote {$count} model stubs\n";
