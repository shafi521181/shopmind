<?php

namespace App\Services\Pos;

/**
 * POS-HW-1 — hardware capability matrix.
 * States: SOFTWARE_VERIFIED | SIMULATED_VERIFIED | PHYSICAL_VERIFIED | BLOCKED
 * PHYSICAL_VERIFIED is never auto-claimed.
 */
class PosHardwareReadinessService
{
    public const SOFTWARE_VERIFIED = 'SOFTWARE_VERIFIED';

    public const SIMULATED_VERIFIED = 'SIMULATED_VERIFIED';

    public const PHYSICAL_VERIFIED = 'PHYSICAL_VERIFIED';

    public const BLOCKED = 'BLOCKED';

    public function __construct(
        private readonly PosReceiptTextLayout $layout,
    ) {}

    /**
     * @return array<string, mixed>
     */
    public function report(): array
    {
        $width = (int) config('shopmind.pos.hardware.receipt_paper_width_mm', 80);
        $width = in_array($width, [58, 80], true) ? $width : 80;

        return [
            'physical_verified_claim' => false,
            'accuracy_status' => 'UNVERIFIED',
            'device_models' => (string) config('shopmind.pos.hardware.device_models', 'UNKNOWN'),
            'drivers' => (string) config('shopmind.pos.hardware.drivers', 'UNKNOWN'),
            'browser_os_requirements' => (string) config('shopmind.pos.hardware.browser_os_requirements', 'UNKNOWN'),
            'secrets_note' => 'No hardware driver secrets are exposed. Receipt payloads exclude customer email/phone.',
            'capabilities' => [
                $this->cap(
                    'keyboard_wedge_scanner',
                    'USB/Bluetooth barcode scanners (keyboard wedge)',
                    self::SOFTWARE_VERIFIED,
                    'Focused search input + Enter terminator maps to exact SKU/barcode lookup. HID wedge only — no WebUSB/WebBluetooth adapter.',
                    ['integration' => 'keyboard_wedge', 'direct_usb_api' => false, 'direct_bluetooth_api' => false],
                ),
                $this->cap(
                    'barcode_mapping',
                    'Barcode → variant mapping',
                    self::SOFTWARE_VERIFIED,
                    'Exact SKU/barcode; unknown / ambiguous / inactive rejected; OOS blocked at add/checkout.',
                    ['errors' => ['sku_not_found', 'ambiguous_barcode', 'variant_unavailable', 'insufficient_stock']],
                ),
                $this->cap(
                    'receipt_browser_print',
                    'Receipt browser print fallback',
                    self::SOFTWARE_VERIFIED,
                    'window.print isolates .pos-receipt; paper width 58mm/80mm configurable.',
                    ['paper_widths_mm' => [58, 80], 'default_mm' => $width, 'channel' => 'browser_print'],
                ),
                $this->cap(
                    'receipt_text_layout',
                    'Printer-safe text layout (58/80mm)',
                    self::SIMULATED_VERIFIED,
                    'Plain-text layout generator for thermal paper; not a device driver.',
                    ['sample_chars_per_line' => $width <= 58 ? 32 : 42],
                ),
                $this->cap(
                    'escpos_direct',
                    'Direct ESC/POS USB/Bluetooth printer',
                    self::BLOCKED,
                    'No ESC/POS adapter implemented — do not claim direct printer support.',
                    ['adapter_implemented' => (bool) config('shopmind.pos.hardware.escpos_adapter_implemented', false)],
                ),
                $this->cap(
                    'cash_drawer',
                    'Cash drawer kick / trigger',
                    self::BLOCKED,
                    'Drawer capability is separate from receipt print. No kick-pulse adapter; simulation only.',
                    [
                        'adapter_implemented' => (bool) config('shopmind.pos.hardware.cash_drawer_adapter_implemented', false),
                        'trigger_mode' => 'simulated_only',
                        'tied_to_receipt_print' => false,
                    ],
                ),
            ],
            'sample_receipt_layout' => $this->layout->render([
                'receipt_number' => 'RCPT-SAMPLE',
                'order_number' => 'ORD-SAMPLE',
                'store' => ['name' => (string) config('app.name', 'ShopMind AI')],
                'customer_label' => 'Walk-in',
                'lines' => [['name' => 'Sample item', 'qty' => 1, 'line_total_amount_minor' => 10000]],
                'total_amount_minor' => 10000,
                'payment_method' => 'cash',
                'currency_code' => 'BDT',
            ], $width),
            'physical_acceptance_checklist' => [
                '1. Identify scanner model/driver/OS (record — currently UNKNOWN).',
                '2. Focus POS search; scan barcode; confirm Enter terminator adds correct variant.',
                '3. Scan unknown / inactive / OOS barcodes — expect safe errors, no cart mutation.',
                '4. Complete cash sale; print receipt via browser; verify 58mm and 80mm alignment.',
                '5. Disconnect/reconnect printer; confirm failure recovery (reprint from Sales).',
                '6. Cash drawer: only if adapter exists — trigger separately from print; currently BLOCKED.',
                '7. Sale / return / reprint flows with stock + cash reconciliation.',
                '8. Duplicate scan and double-submit checkout — single Order / PosSale / stock deduct.',
                '9. Mark PHYSICAL_VERIFIED only after witnessed lab evidence (never auto).',
            ],
            'blockers' => [
                'No physical device models supplied (UNKNOWN).',
                'No direct ESC/POS or cash-drawer adapter.',
                'No WebUSB/WebBluetooth scanner adapter (keyboard wedge only).',
                'Physical lab acceptance not run.',
            ],
        ];
    }

    /**
     * Simulated drawer pulse — never claims hardware open.
     *
     * @return array<string, mixed>
     */
    public function simulateCashDrawerPulse(): array
    {
        return [
            'accepted' => true,
            'mode' => 'simulated',
            'drawer_opened' => false,
            'physical_verified' => false,
            'status' => self::SIMULATED_VERIFIED,
            'note' => 'Simulation only — no ESC/POS kick command was sent to a device.',
        ];
    }

    /**
     * @param  array<string, mixed>  $evidence
     * @return array<string, mixed>
     */
    private function cap(string $code, string $label, string $status, string $note, array $evidence): array
    {
        return [
            'code' => $code,
            'label' => $label,
            'status' => $status,
            'note' => $note,
            'evidence' => $evidence,
            'physical_verified' => false,
        ];
    }
}
