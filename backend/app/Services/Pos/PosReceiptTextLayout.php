<?php

namespace App\Services\Pos;

/**
 * Printer-safe plain-text receipt layout for 58mm / 80mm paper (POS-HW-1).
 * Does not send bytes to a device — used by browser print + future ESC/POS adapters.
 */
class PosReceiptTextLayout
{
    /**
     * @param  array<string, mixed>  $payload
     * @return array{paper_width_mm: int, chars_per_line: int, text: string, channel: string}
     */
    public function render(array $payload, ?int $paperWidthMm = null): array
    {
        $width = $paperWidthMm ?? (int) config('shopmind.pos.hardware.receipt_paper_width_mm', 80);
        $width = in_array($width, [58, 80], true) ? $width : 80;
        $cols = $width <= 58 ? 32 : 42;

        $lines = [];
        $store = is_array($payload['store'] ?? null) ? $payload['store'] : [];
        $lines[] = $this->center((string) ($store['name'] ?? config('app.name', 'ShopMind AI')), $cols);
        if (! empty($store['address'])) {
            $lines[] = $this->center((string) $store['address'], $cols);
        }
        if (! empty($store['phone'])) {
            $lines[] = $this->center('Tel: '.$store['phone'], $cols);
        }
        $lines[] = str_repeat('-', $cols);
        $lines[] = $this->row('Receipt', (string) ($payload['receipt_number'] ?? ''), $cols);
        if (! empty($payload['order_number'])) {
            $lines[] = $this->row('Order', (string) $payload['order_number'], $cols);
        }
        if (! empty($payload['register_code'])) {
            $lines[] = $this->row('Register', (string) $payload['register_code'], $cols);
        }
        if (! empty($payload['cashier_name'])) {
            $lines[] = $this->row('Cashier', (string) $payload['cashier_name'], $cols);
        }
        $lines[] = $this->row('Customer', (string) ($payload['customer_label'] ?? 'Walk-in'), $cols);
        $lines[] = str_repeat('-', $cols);

        foreach ($payload['lines'] ?? [] as $line) {
            if (! is_array($line)) {
                continue;
            }
            $name = (string) ($line['name'] ?? $line['sku'] ?? 'Item');
            $qty = (int) ($line['qty'] ?? 1);
            $total = (int) ($line['line_total_amount_minor'] ?? 0);
            $lines[] = $this->truncate($name, $cols);
            $lines[] = $this->row('  x'.$qty, $this->money($total, (string) ($payload['currency_code'] ?? 'BDT')), $cols);
        }

        $lines[] = str_repeat('-', $cols);
        $lines[] = $this->row('TOTAL', $this->money((int) ($payload['total_amount_minor'] ?? 0), (string) ($payload['currency_code'] ?? 'BDT')), $cols);
        $lines[] = $this->row('Payment', strtoupper((string) ($payload['payment_method'] ?? 'cash')), $cols);
        $lines[] = str_repeat('-', $cols);
        $lines[] = $this->center('Thank you', $cols);
        $lines[] = '';

        return [
            'paper_width_mm' => $width,
            'chars_per_line' => $cols,
            'text' => implode("\n", $lines),
            'channel' => (string) config('shopmind.pos.hardware.receipt_print_channel', 'browser_print'),
        ];
    }

    private function money(int $minor, string $currency): string
    {
        return $currency.' '.number_format($minor / 100, 2, '.', '');
    }

    private function center(string $text, int $cols): string
    {
        $text = $this->truncate($text, $cols);
        $pad = max(0, (int) floor(($cols - mb_strlen($text)) / 2));

        return str_repeat(' ', $pad).$text;
    }

    private function row(string $left, string $right, int $cols): string
    {
        $right = $this->truncate($right, $cols);
        $space = $cols - mb_strlen($right);
        $left = $this->truncate($left, max(0, $space - 1));

        return str_pad($left, max(0, $space), ' ', STR_PAD_RIGHT).$right;
    }

    private function truncate(string $text, int $cols): string
    {
        if ($cols <= 0) {
            return '';
        }
        if (mb_strlen($text) <= $cols) {
            return $text;
        }

        return mb_substr($text, 0, max(0, $cols - 1)).'…';
    }
}
