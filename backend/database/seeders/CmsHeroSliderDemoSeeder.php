<?php

namespace Database\Seeders;

use App\Enums\CmsWorkflowStatus;
use App\Models\CmsPage;
use App\Models\Product;
use App\Models\ProductMedia;
use App\Models\User;
use App\Services\Cms\CmsPageService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * Local demo: attach multi-image hero_slider slides on homepage and publish.
 * Builds wide ecommerce banner canvases (not tiny product thumbs). Safe to re-run.
 */
class CmsHeroSliderDemoSeeder extends Seeder
{
    private const BANNER_W = 1600;

    private const BANNER_H = 760;

    public function run(): void
    {
        $actor = User::query()->where('staff_role', 'admin')->first()
            ?? User::query()->whereNotNull('staff_role')->first();

        if (! $actor) {
            $this->command?->error('No staff user found — run DatabaseSeeder / RbacSeeder first.');

            return;
        }

        $service = app(CmsPageService::class);
        $page = CmsPage::query()->where('slug', 'home')->where('locale', 'en')->first();

        if (! $page) {
            $this->call(CmsHomepageSeeder::class);
            $page = CmsPage::query()->where('slug', 'home')->where('locale', 'en')->first();
        }

        if (! $page) {
            $this->command?->error('Homepage CMS page missing.');

            return;
        }

        $slides = $this->buildSlides();
        $service->upsertSection(
            $page->fresh(),
            's02_hero',
            'hero_slider',
            [
                'eyebrow' => 'ShopMind AI',
                'headline' => 'Less browsing. Better decisions.',
                'subheadline' => 'Rotate hero images from Admin CMS → Homepage → Hero Slider.',
                'slides' => $slides,
                'autoplay' => true,
                'interval_ms' => 6500,
                'cta' => ['label' => 'Shop', 'href' => '/shop'],
            ],
            1,
            true,
            [
                'layout_variant' => 'full_bleed',
                'is_enabled' => true,
                'visibility' => ['desktop' => true, 'mobile' => true],
            ],
            $actor
        );

        $page = $page->fresh('sections');
        $status = (string) $page->workflow_status;
        try {
            if ($status === CmsWorkflowStatus::Draft->value || $status === CmsWorkflowStatus::Archived->value) {
                $service->submitForReview($page->fresh());
                $page = $page->fresh();
                $status = (string) $page->workflow_status;
            }
            if ($status === CmsWorkflowStatus::InReview->value) {
                $service->approve($page->fresh(), $actor);
                $page = $page->fresh();
                $status = (string) $page->workflow_status;
            }
            if (in_array($status, [
                CmsWorkflowStatus::Approved->value,
                CmsWorkflowStatus::Published->value,
                CmsWorkflowStatus::Scheduled->value,
            ], true)) {
                $service->publish($page->fresh('sections'), $actor);
            }
        } catch (\Throwable $e) {
            $this->command?->warn('Could not publish homepage automatically: '.$e->getMessage());
            $this->command?->warn('Open Admin CMS → Homepage → Hero Slider, then Approve & Publish.');

            return;
        }

        $this->command?->info('Published homepage hero_slider with '.count($slides).' image slides.');
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function buildSlides(): array
    {
        $paths = ProductMedia::query()
            ->where('is_primary', true)
            ->where('kind', 'image')
            ->orderByDesc('id')
            ->limit(8)
            ->pluck('path', 'product_id');

        $products = Product::query()
            ->where('status', 'published')
            ->whereIn('id', $paths->keys()->all())
            ->orderByDesc('id')
            ->limit(3)
            ->get();

        $palettes = [
            [[18, 42, 58], [62, 110, 128], [210, 180, 140]],
            [[48, 28, 24], [140, 82, 52], [232, 196, 150]],
            [[24, 48, 40], [58, 110, 86], [188, 210, 176]],
        ];

        $copy = [
            [
                'eyebrow' => 'New season edit',
                'body' => 'Handpicked looks from the live catalog — shop classic or ask AI.',
            ],
            [
                'eyebrow' => 'Home essentials',
                'body' => 'Soft layers and everyday comfort, curated for Bangladesh shopping.',
            ],
            [
                'eyebrow' => 'Kids & family',
                'body' => 'Everyday staples with clear pricing from published products only.',
            ],
        ];

        $slides = [];
        foreach ($products as $index => $product) {
            $sourcePath = $paths->get($product->id);
            $bannerPath = $this->composeBanner(
                $index + 1,
                is_string($sourcePath) ? $sourcePath : null,
                $palettes[$index % count($palettes)],
                $product->name
            );
            $meta = $copy[$index % count($copy)];
            $slides[] = [
                'eyebrow' => $meta['eyebrow'],
                'headline' => $product->name,
                'body' => $product->summary ?: $meta['body'],
                'imageUrl' => '/storage/'.$bannerPath,
                'imageAlt' => $product->name,
                'volumeLabel' => 'Curated drop',
                'cta' => [
                    'label' => 'Shop now',
                    'href' => '/products/'.$product->slug,
                ],
                'secondary_cta' => [
                    'label' => 'Browse all',
                    'href' => '/shop',
                ],
            ];
        }

        while (count($slides) < 3) {
            $n = count($slides) + 1;
            $bannerPath = $this->composeBanner($n, null, $palettes[($n - 1) % count($palettes)], "Hero slide {$n}");
            $meta = $copy[($n - 1) % count($copy)];
            $slides[] = [
                'eyebrow' => $meta['eyebrow'],
                'headline' => "Hero slide {$n}",
                'body' => 'Upload replacement images from Admin → CMS → Homepage → Hero Slider.',
                'imageUrl' => '/storage/'.$bannerPath,
                'imageAlt' => "Hero slide {$n}",
                'volumeLabel' => 'Curated drop',
                'cta' => ['label' => 'Shop', 'href' => '/shop'],
                'secondary_cta' => ['label' => 'Categories', 'href' => '/categories'],
            ];
        }

        return $slides;
    }

    /**
     * @param  array{0: array{0:int,1:int,2:int}, 1: array{0:int,1:int,2:int}, 2: array{0:int,1:int,2:int}}  $palette
     */
    private function composeBanner(int $n, ?string $sourceRelative, array $palette, string $label): string
    {
        $dir = 'cms/hero';
        $filename = 'banner-slide-'.$n.'-'.Str::lower(Str::random(6)).'.jpg';
        $path = $dir.'/'.$filename;

        if (! function_exists('imagecreatetruecolor')) {
            Storage::disk('public')->put(
                $path,
                base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==') ?: ''
            );

            return $path;
        }

        $w = self::BANNER_W;
        $h = self::BANNER_H;
        $canvas = imagecreatetruecolor($w, $h);
        imagealphablending($canvas, true);

        $this->fillDiagonalGradient($canvas, $w, $h, $palette[0], $palette[1]);
        $this->paintSoftOrbs($canvas, $w, $h, $palette[2]);

        $product = $this->loadPublicImage($sourceRelative);
        if ($product) {
            $pw = imagesx($product);
            $ph = imagesy($product);
            $targetH = (int) round($h * 0.78);
            $targetW = (int) round($pw * ($targetH / max(1, $ph)));
            $dstX = (int) round($w * 0.52);
            $dstY = (int) round(($h - $targetH) / 2);
            imagecopyresampled($canvas, $product, $dstX, $dstY, 0, 0, $targetW, $targetH, $pw, $ph);
            imagedestroy($product);
        } else {
            $accent = imagecolorallocatealpha($canvas, $palette[2][0], $palette[2][1], $palette[2][2], 40);
            imagefilledellipse($canvas, (int) ($w * 0.72), (int) ($h * 0.5), 420, 420, $accent);
        }

        // Left readability veil for storefront copy overlay.
        for ($x = 0; $x < (int) ($w * 0.58); $x++) {
            $alpha = (int) min(100, 70 * (1 - ($x / ($w * 0.58))));
            $shade = imagecolorallocatealpha($canvas, 12, 14, 16, 127 - (int) ($alpha * 0.9));
            imageline($canvas, $x, 0, $x, $h, $shade);
        }

        $fg = imagecolorallocate($canvas, 255, 255, 255);
        $muted = imagecolorallocate($canvas, 230, 230, 230);
        imagestring($canvas, 5, 72, 70, 'SHOPMIND AI', $muted);
        imagestring($canvas, 5, 72, 110, $this->shortLabel($label), $fg);

        ob_start();
        imagejpeg($canvas, null, 88);
        imagedestroy($canvas);
        Storage::disk('public')->put($path, (string) ob_get_clean());

        return $path;
    }

    /**
     * @param  array{0:int,1:int,2:int}  $from
     * @param  array{0:int,1:int,2:int}  $to
     */
    private function fillDiagonalGradient($canvas, int $w, int $h, array $from, array $to): void
    {
        for ($y = 0; $y < $h; $y++) {
            $t = $y / max(1, $h - 1);
            $r = (int) round($from[0] + ($to[0] - $from[0]) * $t);
            $g = (int) round($from[1] + ($to[1] - $from[1]) * $t);
            $b = (int) round($from[2] + ($to[2] - $from[2]) * $t);
            $color = imagecolorallocate($canvas, $r, $g, $b);
            imageline($canvas, 0, $y, $w, $y, $color);
        }
    }

    /**
     * @param  array{0:int,1:int,2:int}  $rgb
     */
    private function paintSoftOrbs($canvas, int $w, int $h, array $rgb): void
    {
        $orb = imagecolorallocatealpha($canvas, $rgb[0], $rgb[1], $rgb[2], 90);
        imagefilledellipse($canvas, (int) ($w * 0.18), (int) ($h * 0.2), 360, 260, $orb);
        imagefilledellipse($canvas, (int) ($w * 0.88), (int) ($h * 0.78), 420, 300, $orb);
    }

    private function loadPublicImage(?string $sourceRelative)
    {
        if (! is_string($sourceRelative) || $sourceRelative === '') {
            return null;
        }
        $absolute = Storage::disk('public')->path($sourceRelative);
        if (! is_file($absolute)) {
            return null;
        }
        $data = @file_get_contents($absolute);
        if ($data === false) {
            return null;
        }
        $img = @imagecreatefromstring($data);

        return $img ?: null;
    }

    private function shortLabel(string $label): string
    {
        $clean = trim(preg_replace('/\s+/', ' ', $label) ?? $label);

        return Str::limit($clean, 34, '...');
    }
}
