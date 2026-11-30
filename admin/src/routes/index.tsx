import { lazy, Suspense, useEffect, useState, type ComponentType } from "react";
import { Navigate, Outlet, Route, Routes, useLocation, useNavigationType } from "react-router-dom";
import { LoginPage } from "@/app/LoginPage";
import type { NotificationItem } from "@/components/shell/NotificationsPanel";
import { Spinner } from "@/components/ui/Spinner";
import { useAuth } from "@/context/AuthContext";
import { fetchMyNotifications } from "@/services/governance";

function lazyNamed<TModule, K extends keyof TModule>(
  loader: () => Promise<TModule>,
  key: K,
) {
  return lazy(async () => {
    const mod = await loader();
    return { default: mod[key] as ComponentType<Record<string, never>> };
  });
}

/** Staff chrome (sidebar, navigation config, top bar) stays out of the entry/login bundle. */
const loadAdminShell = () => import("@/layouts/AdminShell");
const AdminShell = lazy(() => loadAdminShell().then((m) => ({ default: m.AdminShell })));

const DashboardPage = lazyNamed(() => import("@/app/DashboardPage"), "DashboardPage");

// Catalog
const CatalogLayout = lazyNamed(() => import("@/features/catalog/CatalogLayout"), "CatalogLayout");
const ProductDirectoryPage = lazyNamed(() => import("@/features/catalog/ProductDirectoryPage"), "ProductDirectoryPage");
const ProductCreatePage = lazyNamed(() => import("@/features/catalog/ProductCreatePage"), "ProductCreatePage");
const ProductEditorPage = lazyNamed(() => import("@/features/catalog/ProductEditorPage"), "ProductEditorPage");
const ProductViewPage = lazyNamed(() => import("@/features/catalog/ProductViewPage"), "ProductViewPage");
const CategoriesPage = lazyNamed(() => import("@/features/catalog/CategoriesPage"), "CategoriesPage");
const BrandsPage = lazyNamed(() => import("@/features/catalog/BrandsPage"), "BrandsPage");
const AttributesPage = lazyNamed(() => import("@/features/catalog/AttributesPage"), "AttributesPage");
const AttributeValuesPage = lazyNamed(
  () => import("@/features/catalog/attributes/AttributeValuesPage"),
  "AttributeValuesPage",
);
const MediaLibraryPage = lazyNamed(() => import("@/features/catalog/MediaLibraryPage"), "MediaLibraryPage");
const BulkOperationsPage = lazyNamed(() => import("@/features/catalog/BulkOperationsPage"), "BulkOperationsPage");

// Inventory
const InventoryLayout = lazyNamed(() => import("@/features/inventory/InventoryLayout"), "InventoryLayout");
const InventoryDashboardPage = lazyNamed(() => import("@/features/inventory/InventoryDashboardPage"), "InventoryDashboardPage");
const StockViewsPage = lazyNamed(() => import("@/features/inventory/StockViewsPage"), "StockViewsPage");
const WarehousesPage = lazyNamed(() => import("@/features/inventory/WarehousesPage"), "WarehousesPage");
const MovementsPage = lazyNamed(() => import("@/features/inventory/MovementsPage"), "MovementsPage");
const AdjustmentsPage = lazyNamed(() => import("@/features/inventory/AdjustmentsPage"), "AdjustmentsPage");
const ReservationsPage = lazyNamed(() => import("@/features/inventory/ReservationsPage"), "ReservationsPage");
const TransfersPage = lazyNamed(() => import("@/features/inventory/TransfersPage"), "TransfersPage");
const PurchaseOrdersPage = lazyNamed(() => import("@/features/inventory/PurchaseOrdersPage"), "PurchaseOrdersPage");
const GoodsReceiptsPage = lazyNamed(() => import("@/features/inventory/GoodsReceiptsPage"), "GoodsReceiptsPage");
const CycleCountsPage = lazyNamed(() => import("@/features/inventory/CycleCountsPage"), "CycleCountsPage");
const AlertsPage = lazyNamed(() => import("@/features/inventory/AlertsPage"), "AlertsPage");
const SuppliersPage = lazyNamed(() => import("@/features/inventory/SuppliersPage"), "SuppliersPage");

// Orders
const OrdersLayout = lazyNamed(() => import("@/features/orders/OrdersLayout"), "OrdersLayout");
const OrderDirectoryPage = lazyNamed(() => import("@/features/orders/OrderDirectoryPage"), "OrderDirectoryPage");
const OrderDetailPage = lazyNamed(() => import("@/features/orders/OrderDetailPage"), "OrderDetailPage");

// POS
const PosLayout = lazyNamed(() => import("@/features/pos/PosLayout"), "PosLayout");
const PosRegistersPage = lazyNamed(() => import("@/features/pos/PosPages"), "PosRegistersPage");
const PosCheckoutPage = lazyNamed(() => import("@/features/pos/PosPages"), "PosCheckoutPage");
const PosShiftsPage = lazyNamed(() => import("@/features/pos/PosPages"), "PosShiftsPage");
const PosSalesPage = lazyNamed(() => import("@/features/pos/PosPages"), "PosSalesPage");
const PosReturnsPage = lazyNamed(() => import("@/features/pos/PosPages"), "PosReturnsPage");
const PosClosingPage = lazyNamed(() => import("@/features/pos/PosPages"), "PosClosingPage");

// CRM & Support
const CrmLayout = lazyNamed(() => import("@/features/crm/CrmLayout"), "CrmLayout");
const CustomerDirectoryPage = lazyNamed(() => import("@/features/crm/CustomerDirectoryPage"), "CustomerDirectoryPage");
const Customer360Page = lazyNamed(() => import("@/features/crm/Customer360Page"), "Customer360Page");
const SegmentsPage = lazyNamed(() => import("@/features/crm/SegmentsPage"), "SegmentsPage");
const CrmCampaignsPage = lazyNamed(() => import("@/features/crm/CrmCampaignsPage"), "CrmCampaignsPage");
const InboxPage = lazyNamed(() => import("@/features/crm/InboxPage"), "InboxPage");
const ConversationWorkspacePage = lazyNamed(() => import("@/features/crm/ConversationWorkspacePage"), "ConversationWorkspacePage");
const SupportLayout = lazyNamed(() => import("@/features/support/SupportLayout"), "SupportLayout");
const TicketDirectoryPage = lazyNamed(() => import("@/features/support/TicketDirectoryPage"), "TicketDirectoryPage");
const TicketDetailPage = lazyNamed(() => import("@/features/support/TicketDetailPage"), "TicketDetailPage");

// B2B
const B2bLayout = lazyNamed(() => import("@/features/b2b/B2bLayout"), "B2bLayout");
const CompaniesPage = lazyNamed(() => import("@/features/b2b/CompaniesPage"), "CompaniesPage");
const RfqInboxPage = lazyNamed(() => import("@/features/b2b/RfqInboxPage"), "RfqInboxPage");
const QuotationsPage = lazyNamed(() => import("@/features/b2b/QuotationsPage"), "QuotationsPage");
const PricingPage = lazyNamed(() => import("@/features/b2b/PricingPage"), "PricingPage");
const ReceivablesPage = lazyNamed(() => import("@/features/b2b/ReceivablesPage"), "ReceivablesPage");

// Growth & Marketing
const GrowthLayout = lazyNamed(() => import("@/features/growth/GrowthLayout"), "GrowthLayout");
const CampaignDashboardPage = lazyNamed(() => import("@/features/growth/CampaignDashboardPage"), "CampaignDashboardPage");
const CampaignBuilderPage = lazyNamed(() => import("@/features/growth/CampaignBuilderPage"), "CampaignBuilderPage");
const CouponsPage = lazyNamed(() => import("@/features/growth/CouponsPage"), "CouponsPage");
const FlashSalesPage = lazyNamed(() => import("@/features/growth/FlashSalesPage"), "FlashSalesPage");
const AutomationPage = lazyNamed(() => import("@/features/growth/AutomationPage"), "AutomationPage");
const AbandonedCartsPage = lazyNamed(() => import("@/features/growth/AbandonedCartsPage"), "AbandonedCartsPage");
const MarketingAnalyticsPage = lazyNamed(() => import("@/features/growth/MarketingAnalyticsPage"), "MarketingAnalyticsPage");
const LoyaltyPage = lazyNamed(() => import("@/features/growth/LoyaltyPage"), "LoyaltyPage");
const ReferralsPage = lazyNamed(() => import("@/features/growth/ReferralsPage"), "ReferralsPage");
const GiftCardsPage = lazyNamed(() => import("@/features/growth/GiftCardsPage"), "GiftCardsPage");

// AI Operations Center
const AiLayout = lazyNamed(() => import("@/features/ai/AiLayout"), "AiLayout");
const AiDashboardPage = lazyNamed(() => import("@/features/ai/AiDashboardPage"), "AiDashboardPage");
const AiProvidersPage = lazyNamed(() => import("@/features/ai/AiProvidersPage"), "AiProvidersPage");
const AiUsagePage = lazyNamed(() => import("@/features/ai/AiUsagePage"), "AiUsagePage");
const AiSessionsPage = lazyNamed(() => import("@/features/ai/AiSessionsPage"), "AiSessionsPage");
const AiEvaluationsPage = lazyNamed(() => import("@/features/ai/AiEvaluationsPage"), "AiEvaluationsPage");
const AiApprovalsPage = lazyNamed(() => import("@/features/ai/AiApprovalsPage"), "AiApprovalsPage");
const AiSearchAnalyticsPage = lazyNamed(() => import("@/features/ai/AiSearchAnalyticsPage"), "AiSearchAnalyticsPage");
const AiRecommendationsPage = lazyNamed(() => import("@/features/ai/AiRecommendationsPage"), "AiRecommendationsPage");
const AiForecastingPage = lazyNamed(() => import("@/features/ai/AiForecastingPage"), "AiForecastingPage");
const AiIncidentsPage = lazyNamed(() => import("@/features/ai/AiIncidentsPage"), "AiIncidentsPage");

// CMS (preserved lazy chunking from M5)
const CmsLayout = lazyNamed(() => import("@/features/cms/CmsLayout"), "CmsLayout");
const PageDirectoryPage = lazyNamed(() => import("@/features/cms/PageDirectoryPage"), "PageDirectoryPage");
const HomepageManagerPage = lazyNamed(() => import("@/features/cms/HomepageManagerPage"), "HomepageManagerPage");
const SectionBuilderPage = lazyNamed(() => import("@/features/cms/SectionBuilderPage"), "SectionBuilderPage");
const GlobalSectionsPage = lazyNamed(() => import("@/features/cms/GlobalSectionsPage"), "GlobalSectionsPage");
const ArticlesPage = lazyNamed(() => import("@/features/cms/ArticlesPage"), "ArticlesPage");
const CmsMediaPage = lazyNamed(() => import("@/features/cms/CmsMediaPage"), "CmsMediaPage");
const NavigationManagerPage = lazyNamed(() => import("@/features/cms/NavigationManagerPage"), "NavigationManagerPage");
const FormsManagerPage = lazyNamed(() => import("@/features/cms/FormsManagerPage"), "FormsManagerPage");
const SchedulesPage = lazyNamed(() => import("@/features/cms/SchedulesPage"), "SchedulesPage");
const SeoPage = lazyNamed(() => import("@/features/cms/SeoPage"), "SeoPage");
const LocalizationPage = lazyNamed(() => import("@/features/cms/LocalizationPage"), "LocalizationPage");
const VisualBuilderPage = lazyNamed(() => import("@/features/cms/builder/VisualBuilderPage"), "VisualBuilderPage");

// Reviews
const ReviewsLayout = lazyNamed(() => import("@/features/reviews/ReviewsLayout"), "ReviewsLayout");
const ReviewModerationPage = lazyNamed(() => import("@/features/reviews/ReviewsPages"), "ReviewModerationPage");
const ReviewReportingPage = lazyNamed(() => import("@/features/reviews/ReviewsPages"), "ReviewReportingPage");
const ReviewAnalyticsPage = lazyNamed(() => import("@/features/reviews/ReviewsPages"), "ReviewAnalyticsPage");

// Finance & Analytics
const FinanceLayout = lazyNamed(() => import("@/features/finance/FinanceLayout"), "FinanceLayout");
const FinanceDashboardPage = lazyNamed(() => import("@/features/finance/FinanceDashboardPage"), "FinanceDashboardPage");
const FinanceTransactionsPage = lazyNamed(() => import("@/features/finance/FinancePages"), "FinanceTransactionsPage");
const FinanceSettlementsPage = lazyNamed(() => import("@/features/finance/FinancePages"), "FinanceSettlementsPage");
const FinanceReconciliationPage = lazyNamed(() => import("@/features/finance/FinancePages"), "FinanceReconciliationPage");
const FinanceInvoicesPage = lazyNamed(() => import("@/features/finance/FinancePages"), "FinanceInvoicesPage");
const FinanceCreditNotesPage = lazyNamed(() => import("@/features/finance/FinancePages"), "FinanceCreditNotesPage");
const FinanceRefundsPage = lazyNamed(() => import("@/features/finance/FinancePages"), "FinanceRefundsPage");
const FinanceReceivablesPage = lazyNamed(() => import("@/features/finance/FinancePages"), "FinanceReceivablesPage");
const FinanceChargebacksPage = lazyNamed(() => import("@/features/finance/FinancePages"), "FinanceChargebacksPage");
const FinanceLiabilitiesPage = lazyNamed(() => import("@/features/finance/FinancePages"), "FinanceLiabilitiesPage");
const FinanceProfitabilityPage = lazyNamed(() => import("@/features/finance/FinancePages"), "FinanceProfitabilityPage");
const FinanceApprovalsPage = lazyNamed(() => import("@/features/finance/FinancePages"), "FinanceApprovalsPage");
const FinanceReportsPage = lazyNamed(() => import("@/features/finance/FinancePages"), "FinanceReportsPage");

const AnalyticsLayout = lazyNamed(() => import("@/features/analytics/AnalyticsLayout"), "AnalyticsLayout");
const AnalyticsOverviewPage = lazyNamed(() => import("@/features/analytics/AnalyticsPages"), "AnalyticsOverviewPage");
const AnalyticsSalesPage = lazyNamed(() => import("@/features/analytics/AnalyticsPages"), "AnalyticsSalesPage");
const AnalyticsProductsPage = lazyNamed(() => import("@/features/analytics/AnalyticsPages"), "AnalyticsProductsPage");
const AnalyticsCustomersPage = lazyNamed(() => import("@/features/analytics/AnalyticsPages"), "AnalyticsCustomersPage");
const AnalyticsCampaignsPage = lazyNamed(() => import("@/features/analytics/AnalyticsPages"), "AnalyticsCampaignsPage");
const AnalyticsAiPage = lazyNamed(() => import("@/features/analytics/AnalyticsPages"), "AnalyticsAiPage");
const AnalyticsExportsPage = lazyNamed(() => import("@/features/analytics/AnalyticsPages"), "AnalyticsExportsPage");

// Administration (Staff, RBAC, Security, Settings)
const AdminUsersLayout = lazyNamed(() => import("@/features/admin/AdminUsersLayout"), "AdminUsersLayout");
const AdminSettingsLayout = lazyNamed(() => import("@/features/admin/AdminSettingsLayout"), "AdminSettingsLayout");
const StaffDirectoryPage = lazyNamed(() => import("@/features/admin/StaffPages"), "StaffDirectoryPage");
const StaffInvitationsPage = lazyNamed(() => import("@/features/admin/StaffPages"), "StaffInvitationsPage");
const TeamsDepartmentsPage = lazyNamed(() => import("@/features/admin/StaffPages"), "TeamsDepartmentsPage");
const StaffProfileRoute = lazyNamed(() => import("@/features/admin/StaffProfileRoute"), "StaffProfileRoute");
const RolesPage = lazyNamed(() => import("@/features/admin/RbacPages"), "RolesPage");
const PermissionMatrixPage = lazyNamed(() => import("@/features/admin/RbacPages"), "PermissionMatrixPage");
const EffectivePermissionsPage = lazyNamed(() => import("@/features/admin/RbacPages"), "EffectivePermissionsPage");
const AccessReviewsPage = lazyNamed(() => import("@/features/admin/RbacPages"), "AccessReviewsPage");
const SeparationOfDutiesPage = lazyNamed(() => import("@/features/admin/RbacPages"), "SeparationOfDutiesPage");
const ApprovalPoliciesPage = lazyNamed(() => import("@/features/admin/RbacPages"), "ApprovalPoliciesPage");
const ApprovalQueuePage = lazyNamed(() => import("@/features/admin/RbacPages"), "ApprovalQueuePage");
const GeneralSettingsPage = lazyNamed(() => import("@/features/admin/SystemSettingsPages"), "GeneralSettingsPage");
const NotificationTemplatesPage = lazyNamed(() => import("@/features/admin/SystemSettingsPages"), "NotificationTemplatesPage");
const LocalizationSettingsPage = lazyNamed(() => import("@/features/admin/SystemSettingsPages"), "LocalizationSettingsPage");
const RetentionPage = lazyNamed(() => import("@/features/admin/SystemSettingsPages"), "RetentionPage");
const PrivacyPage = lazyNamed(() => import("@/features/admin/SystemSettingsPages"), "PrivacyPage");
const FeatureFlagsPage = lazyNamed(() => import("@/features/admin/SystemSettingsPages"), "FeatureFlagsPage");
const SystemHealthPage = lazyNamed(() => import("@/features/admin/SystemSettingsPages"), "SystemHealthPage");
const ConfigHistoryPage = lazyNamed(() => import("@/features/admin/SystemSettingsPages"), "ConfigHistoryPage");
const SecurityMfaPage = lazyNamed(() => import("@/features/admin/SecuritySettingsPages"), "SecurityMfaPage");
const SessionsDevicesPage = lazyNamed(() => import("@/features/admin/SecuritySettingsPages"), "SessionsDevicesPage");
const SecurityEventsPage = lazyNamed(() => import("@/features/admin/SecuritySettingsPages"), "SecurityEventsPage");
const AuditLogPage = lazyNamed(() => import("@/features/admin/SecuritySettingsPages"), "AuditLogPage");
const ApiCredentialsPage = lazyNamed(() => import("@/features/admin/SecuritySettingsPages"), "ApiCredentialsPage");
const WebhooksPage = lazyNamed(() => import("@/features/admin/SecuritySettingsPages"), "WebhooksPage");
const IntegrationsPage = lazyNamed(() => import("@/features/admin/SecuritySettingsPages"), "IntegrationsPage");
const ShippingSettingsPage = lazyNamed(() => import("@/features/admin/ShippingSettingsPage"), "ShippingSettingsPage");
const PaymentSettingsPage = lazyNamed(() => import("@/features/admin/PaymentSettingsPage"), "PaymentSettingsPage");
const TrackingSettingsPage = lazyNamed(() => import("@/features/admin/TrackingSettingsPage"), "TrackingSettingsPage");
const FxSettingsPage = lazyNamed(() => import("@/features/admin/FxSettingsPage"), "FxSettingsPage");

function RouteFallback() {
  return (
    <div className="p-8">
      <Spinner label="Loading module…" />
    </div>
  );
}

/**
 * Pages read URL filters on mount only (`useServerTable`), so a push/pop to the same pathname
 * with a different query (e.g. All Orders → Pending Orders) must remount the routed tree.
 * REPLACE navigations — the tables' own URL sync — never remount.
 */
function useSamePathRemountKey(): number {
  const location = useLocation();
  const navigationType = useNavigationType();
  const [seen, setSeen] = useState({ key: location.key, pathname: location.pathname, search: location.search, generation: 0 });

  if (seen.key !== location.key) {
    const remount =
      navigationType !== "REPLACE" && seen.pathname === location.pathname && seen.search !== location.search;
    setSeen({
      key: location.key,
      pathname: location.pathname,
      search: location.search,
      generation: seen.generation + (remount ? 1 : 0),
    });
  }
  return seen.generation;
}

function ProtectedShell() {
  const { isAuthenticated, isLoading } = useAuth();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const outletKey = useSamePathRemountKey();

  useEffect(() => {
    void loadAdminShell();
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    void fetchMyNotifications()
      .then((res) => {
        if (cancelled) return;
        const items: NotificationItem[] = (res.data?.items ?? []).map((n) => ({
          id: n.id,
          title: n.title,
          body: "Operational queue requiring attention",
          href: n.href,
          tone:
            n.severity === "error"
              ? "danger"
              : n.severity === "warning"
                ? "warn"
                : "violet",
        }));
        setNotifications(items);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner label="Checking staff session…" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <Spinner label="Loading workspace…" />
        </div>
      }
    >
      <AdminShell notifications={notifications}>
        <Suspense fallback={<RouteFallback />}>
          <Outlet key={outletKey} />
        </Suspense>
      </AdminShell>
    </Suspense>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<ProtectedShell />}>
        <Route index element={<DashboardPage />} />

        <Route path="commerce/catalog" element={<CatalogLayout />}>
          <Route index element={<Navigate to="products" replace />} />
          <Route path="products" element={<ProductDirectoryPage />} />
          <Route path="products/new" element={<ProductCreatePage />} />
          <Route path="products/:productId/view" element={<ProductViewPage />} />
          <Route path="products/:productId" element={<ProductEditorPage />} />
          <Route path="categories" element={<CategoriesPage />} />
          <Route path="brands" element={<BrandsPage />} />
          <Route path="attributes" element={<AttributesPage />} />
          <Route path="attributes/:attributeId/values" element={<AttributeValuesPage />} />
          <Route path="media" element={<MediaLibraryPage />} />
          <Route path="bulk" element={<BulkOperationsPage />} />
        </Route>

        <Route path="commerce/inventory" element={<InventoryLayout />}>
          <Route index element={<InventoryDashboardPage />} />
          <Route path="stock" element={<StockViewsPage />} />
          <Route path="warehouses" element={<WarehousesPage />} />
          <Route path="movements" element={<MovementsPage />} />
          <Route path="adjustments" element={<AdjustmentsPage />} />
          <Route path="reservations" element={<ReservationsPage />} />
          <Route path="transfers" element={<TransfersPage />} />
          <Route path="purchase-orders" element={<PurchaseOrdersPage />} />
          <Route path="suppliers" element={<SuppliersPage />} />
          <Route path="goods-receipts" element={<GoodsReceiptsPage />} />
          <Route path="cycle-counts" element={<CycleCountsPage />} />
          <Route path="alerts" element={<AlertsPage />} />
        </Route>

        <Route path="commerce/orders" element={<OrdersLayout />}>
          <Route index element={<OrderDirectoryPage />} />
          <Route path=":orderNumber" element={<OrderDetailPage />} />
        </Route>

        <Route path="commerce/pos" element={<PosLayout />}>
          <Route index element={<PosRegistersPage />} />
          <Route path="checkout" element={<PosCheckoutPage />} />
          <Route path="shifts" element={<PosShiftsPage />} />
          <Route path="sales" element={<PosSalesPage />} />
          <Route path="returns" element={<PosReturnsPage />} />
          <Route path="close" element={<PosClosingPage />} />
        </Route>

        <Route path="customers/support" element={<SupportLayout />}>
          <Route index element={<TicketDirectoryPage />} />
          <Route path=":ticketId" element={<TicketDetailPage />} />
        </Route>

        <Route path="customers/b2b" element={<B2bLayout />}>
          <Route index element={<CompaniesPage />} />
          <Route path="rfqs" element={<RfqInboxPage />} />
          <Route path="quotations" element={<QuotationsPage />} />
          <Route path="pricing" element={<PricingPage />} />
          <Route path="receivables" element={<ReceivablesPage />} />
        </Route>

        <Route path="customers" element={<CrmLayout />}>
          <Route index element={<CustomerDirectoryPage />} />
          <Route path="segments" element={<SegmentsPage />} />
          <Route path="inbox" element={<InboxPage />} />
          <Route path="inbox/:conversationId" element={<ConversationWorkspacePage />} />
          <Route path=":customerId" element={<Customer360Page />} />
        </Route>

        <Route path="growth" element={<GrowthLayout />}>
          <Route path="promotions" element={<CampaignDashboardPage />} />
          <Route path="promotions/builder" element={<CampaignBuilderPage />} />
          <Route path="promotions/coupons" element={<CouponsPage />} />
          <Route path="promotions/flash" element={<FlashSalesPage />} />
          <Route path="promotions/automation" element={<AutomationPage />} />
          <Route path="promotions/abandoned" element={<AbandonedCartsPage />} />
          <Route path="promotions/analytics" element={<MarketingAnalyticsPage />} />
          <Route path="loyalty" element={<LoyaltyPage />} />
          <Route path="loyalty/referrals" element={<ReferralsPage />} />
          <Route path="loyalty/gift-cards" element={<GiftCardsPage />} />
        </Route>

        <Route path="ai" element={<AiLayout />}>
          <Route index element={<AiDashboardPage />} />
          <Route path="providers" element={<AiProvidersPage />} />
          <Route path="usage" element={<AiUsagePage />} />
          <Route path="sessions" element={<AiSessionsPage />} />
          <Route path="evaluations" element={<AiEvaluationsPage />} />
          <Route path="approvals" element={<AiApprovalsPage />} />
          <Route path="search" element={<AiSearchAnalyticsPage />} />
          <Route path="recommendations" element={<AiRecommendationsPage />} />
          <Route path="forecasting" element={<AiForecastingPage />} />
          <Route path="incidents" element={<AiIncidentsPage />} />
        </Route>

        <Route path="content/cms" element={<CmsLayout />}>
          <Route index element={<PageDirectoryPage />} />
          <Route path="homepage" element={<HomepageManagerPage />} />
          <Route path="builder" element={<SectionBuilderPage />} />
          <Route path="global-sections" element={<GlobalSectionsPage />} />
          <Route path="articles" element={<ArticlesPage />} />
          <Route path="media" element={<CmsMediaPage />} />
          <Route path="navigation" element={<NavigationManagerPage />} />
          <Route path="forms" element={<FormsManagerPage />} />
          <Route path="schedules" element={<SchedulesPage />} />
          <Route path="seo" element={<SeoPage />} />
          <Route path="localization" element={<LocalizationPage />} />
        </Route>
        <Route path="content/cms/visual/:pageId" element={<VisualBuilderPage />} />
        <Route path="content/reviews" element={<ReviewsLayout />}>
          <Route index element={<ReviewModerationPage />} />
          <Route path="reporting" element={<ReviewReportingPage />} />
          <Route path="analytics" element={<ReviewAnalyticsPage />} />
        </Route>

        <Route path="finance" element={<FinanceLayout />}>
          <Route index element={<FinanceDashboardPage />} />
          <Route path="transactions" element={<FinanceTransactionsPage />} />
          <Route path="settlements" element={<FinanceSettlementsPage />} />
          <Route path="reconciliation" element={<FinanceReconciliationPage />} />
          <Route path="invoices" element={<FinanceInvoicesPage />} />
          <Route path="credit-notes" element={<FinanceCreditNotesPage />} />
          <Route path="refunds" element={<FinanceRefundsPage />} />
          <Route path="receivables" element={<FinanceReceivablesPage />} />
          <Route path="chargebacks" element={<FinanceChargebacksPage />} />
          <Route path="liabilities" element={<FinanceLiabilitiesPage />} />
          <Route path="profitability" element={<FinanceProfitabilityPage />} />
          <Route path="approvals" element={<FinanceApprovalsPage />} />
          <Route path="reports" element={<FinanceReportsPage />} />
        </Route>

        <Route path="finance/analytics" element={<AnalyticsLayout />}>
          <Route index element={<AnalyticsOverviewPage />} />
          <Route path="sales" element={<AnalyticsSalesPage />} />
          <Route path="products" element={<AnalyticsProductsPage />} />
          <Route path="customers" element={<AnalyticsCustomersPage />} />
          <Route path="campaigns" element={<AnalyticsCampaignsPage />} />
          <Route path="ai" element={<AnalyticsAiPage />} />
          <Route path="exports" element={<AnalyticsExportsPage />} />
        </Route>

        <Route path="admin/users" element={<AdminUsersLayout />}>
          <Route index element={<StaffDirectoryPage />} />
          <Route path="invitations" element={<StaffInvitationsPage />} />
          <Route path="teams" element={<TeamsDepartmentsPage />} />
          <Route path="rbac" element={<RolesPage />} />
          <Route path="matrix" element={<PermissionMatrixPage />} />
          <Route path="preview" element={<EffectivePermissionsPage />} />
          <Route path="access-reviews" element={<AccessReviewsPage />} />
          <Route path="sod" element={<SeparationOfDutiesPage />} />
          <Route path="approvals" element={<ApprovalPoliciesPage />} />
          <Route path="approval-queue" element={<ApprovalQueuePage />} />
          <Route path=":userId" element={<StaffProfileRoute />} />
        </Route>

        <Route path="admin/settings" element={<AdminSettingsLayout />}>
          <Route index element={<GeneralSettingsPage />} />
          <Route path="payments" element={<PaymentSettingsPage />} />
          <Route path="tracking" element={<TrackingSettingsPage />} />
          <Route path="fx" element={<FxSettingsPage />} />
          <Route path="shipping" element={<ShippingSettingsPage />} />
          <Route path="notifications" element={<NotificationTemplatesPage />} />
          <Route path="localization" element={<LocalizationSettingsPage />} />
          <Route path="retention" element={<RetentionPage />} />
          <Route path="privacy" element={<PrivacyPage />} />
          <Route path="flags" element={<FeatureFlagsPage />} />
          <Route path="health" element={<SystemHealthPage />} />
          <Route path="history" element={<ConfigHistoryPage />} />
          <Route path="security" element={<SecurityMfaPage />} />
          <Route path="sessions" element={<SessionsDevicesPage />} />
          <Route path="security-events" element={<SecurityEventsPage />} />
          <Route path="audit" element={<AuditLogPage />} />
          <Route path="credentials" element={<ApiCredentialsPage />} />
          <Route path="webhooks" element={<WebhooksPage />} />
          <Route path="integrations" element={<IntegrationsPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
