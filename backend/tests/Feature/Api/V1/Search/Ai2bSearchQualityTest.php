<?php

namespace Tests\Feature\Api\V1\Search;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Services\Ai\IntentExtractionService;
use App\Services\Ai\Search\SqlCatalogSearchIndex;
use App\Services\Search\DisabledSemanticRetrieval;
use App\Services\Search\SearchEvaluationService;
use App\Services\Search\SearchSynonymDictionary;
use App\Services\Search\SearchTypoCorrector;
use App\Support\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;
use Tests\TestCase;

class Ai2bSearchQualityTest extends TestCase
{
    use RefreshDatabase;

    public function test_synonym_typo_and_spec_tokens_stay_bounded(): void
    {
        $dictionary = app(SearchSynonymDictionary::class);
        $this->assertSame('saree', $dictionary->canonical('sari'));
        $this->assertSame('saree', $dictionary->canonical($dictionary->canonical('শাড়ি')));
        $this->assertNotContains('power bank', $dictionary->forms('battery'));
        $this->assertLessThanOrEqual(6, count($dictionary->forms('mobile')));

        $typos = app(SearchTypoCorrector::class);
        $this->assertSame('saree', $typos->correct('sare'));
        $this->assertSame('mobile', $typos->correct('mobail'));
        $this->assertSame('samsung', $typos->correct('samsng'));
        $this->assertNull($typos->correct('12.8v'));
        $this->assertNull($typos->correct('100ah'));
        $this->assertNull($typos->correct('128gb'));
        $this->assertFalse(app(DisabledSemanticRetrieval::class)->available());
        $this->assertSame([], app(DisabledSemanticRetrieval::class)->search('cotton clothing'));

        $extracted = app(IntentExtractionService::class)->extract('12.8V 100Ah battery under 20000 taka');
        $this->assertStringContainsString('12.8v', (string) $extracted['filters']['q']);
        $this->assertStringContainsString('100ah', (string) $extracted['filters']['q']);
        $this->assertStringNotContainsString('100wh', (string) $extracted['filters']['q']);
        $this->assertNotNull($extracted['budget_minor']);

        $banglish = app(IntentExtractionService::class)->extract('2500 takar moddhe saree');
        $this->assertNotNull($banglish['budget_minor']);
        $this->assertStringContainsString('saree', (string) $banglish['filters']['q']);
    }

    public function test_ranked_catalog_beats_phrase_baseline_without_leaks(): void
    {
        [$records, $blocked] = $this->catalog();
        $queries = $this->queries();
        $this->assertGreaterThanOrEqual(80, count($records) + count($blocked));
        $this->assertGreaterThanOrEqual(60, count($queries));

        $metrics = $this->measure($records, $queries, 'lexical_enhanced');
        config(['shopmind.ai.search.mode' => 'lexical']);
        $baseline = $this->measure($records, $queries, 'lexical');
        config(['shopmind.ai.search.mode' => 'lexical_enhanced']);

        $this->assertSame(0, $metrics['unsafe']);
        $this->assertSame(0, $metrics['filter_violations']);
        $this->assertGreaterThan($baseline['typo_mrr'], $metrics['typo_mrr']);
        $this->assertGreaterThan(0.5, $metrics['mrr']);
        fwrite(STDERR, sprintf(
            "AI2B_METRICS products=%d queries=%d p5=%.3f r10=%.3f mrr=%.3f ndcg=%.3f typo_mrr=%.3f baseline_p5=%.3f baseline_mrr=%.3f baseline_typo_mrr=%.3f bn_mrr=%.3f banglish_mrr=%.3f en_mrr=%.3f zero=%.3f unsafe=%d filter_violations=%d p50=%.2f p95=%.2f queries_sql=%d\n",
            count($records) + count($blocked),
            count($queries),
            $metrics['p5'],
            $metrics['r10'],
            $metrics['mrr'],
            $metrics['ndcg'],
            $metrics['typo_mrr'],
            $baseline['p5'],
            $baseline['mrr'],
            $baseline['typo_mrr'],
            $metrics['bn_mrr'],
            $metrics['banglish_mrr'],
            $metrics['en_mrr'],
            $metrics['zero_result_rate'],
            $metrics['unsafe'],
            $metrics['filter_violations'],
            $metrics['p50'],
            $metrics['p95'],
            $metrics['sql']
        ));
    }

    public function test_follow_up_keeps_budget_and_public_contract(): void
    {
        $category = Category::factory()->create(['name' => 'Shirt', 'slug' => 'shirt-ai2b', 'is_active' => true]);
        $brand = Brand::factory()->create(['name' => 'House AI2B', 'slug' => 'house-ai2b', 'is_active' => true]);
        $black = $this->make($category, $brand, 'Black Cotton Shirt', 'shirt', 'Black', 1800, true);
        $this->make($category, $brand, 'White Cotton Shirt', 'shirt', 'White', 1800, true);
        $this->make($category, $brand, 'Black Silk Shirt', 'shirt', 'Black', 4500, true);

        $session = $this->postJson('/api/v1/ai/sessions', ['locale' => 'en'])->assertCreated()->json('data.session_token');
        $first = $this->postJson('/api/v1/ai/sessions/'.$session.'/chat', [
            'message' => 'Show shirts under 3000 taka',
        ])->assertOk();
        $first->assertJsonPath('data.live_model_called', false);
        $this->assertContains($black->id, collect($first->json('data.products'))->pluck('id')->all());

        $second = $this->postJson('/api/v1/ai/sessions/'.$session.'/chat', [
            'message' => 'Only black',
        ])->assertOk();
        $ids = collect($second->json('data.products'))->pluck('id')->all();
        $this->assertContains($black->id, $ids);
        $this->assertNotContains(Product::query()->where('name', 'White Cotton Shirt')->value('id'), $ids);
        $this->assertNotContains(Product::query()->where('name', 'Black Silk Shirt')->value('id'), $ids);
        $this->assertFalse($second->json('data.live_model_called'));

        $sareeCategory = Category::factory()->create(['name' => 'Saree', 'slug' => 'saree-ai2b', 'is_active' => true]);
        $saree = $this->make($sareeCategory, $brand, 'Green Cotton Saree', 'saree', 'Green', 4500, true);
        $third = $this->postJson('/api/v1/ai/sessions/'.$session.'/chat', [
            'message' => 'সবুজ শাড়ি',
        ])->assertOk();
        $thirdIds = collect($third->json('data.products'))->pluck('id')->all();
        $this->assertContains($saree->id, $thirdIds);
        $this->assertNotContains($black->id, $thirdIds);
        $this->assertFalse($third->json('data.live_model_called'));

        $search = $this->getJson('/api/v1/ai/search?q=saree')->assertOk();
        $search->assertJsonPath('data.semantic_available', false);
        $this->assertContains($search->json('data.retrieval_driver'), ['mysql_sql', 'mysql_sql_fallback']);
        $this->assertArrayNotHasKey('searchable_text', $search->json('data'));

        $route = collect(Route::getRoutes())->first(fn ($item) => $item->uri() === 'api/v1/ai/search');
        $this->assertNotNull($route);
        $this->assertContains('throttle:ai', $route->gatherMiddleware());
    }

    /**
     * @param  list<array<string, mixed>>  $records
     * @param  list<array<string, mixed>>  $queries
     * @return array<string, float|int>
     */
    private function measure(array $records, array $queries, string $mode): array
    {
        config(['shopmind.ai.search.mode' => $mode]);
        $evaluation = app(SearchEvaluationService::class);
        $index = app(SqlCatalogSearchIndex::class);
        $intents = app(IntentExtractionService::class);
        $p5 = $r10 = $mrr = $ndcg = $typoMrr = 0.0;
        $langMrr = ['en' => 0.0, 'bn' => 0.0, 'banglish' => 0.0];
        $langCount = ['en' => 0, 'bn' => 0, 'banglish' => 0];
        $labeled = $typoCount = $zeros = $unsafe = $filterViolations = 0;
        $samples = [];
        $sql = 0;
        $blocked = array_column(array_filter($records, fn ($record) => ! $record['published']), 'id');

        foreach ($queries as $query) {
            $relevant = array_column(array_filter($records, $query['relevant']), 'id');
            DB::flushQueryLog();
            DB::enableQueryLog();
            $started = microtime(true);
            $extracted = $intents->extract($query['q']);
            $hits = $index->search(array_merge($extracted['filters'], ['limit' => 10]));
            $samples[] = (microtime(true) - $started) * 1000;
            $sql = max($sql, count(DB::getQueryLog()));
            $ids = array_column($hits, 'product_id');
            if (array_intersect($ids, $blocked) !== []) {
                $unsafe++;
            }
            foreach ($ids as $id) {
                $row = collect($records)->firstWhere('id', $id);
                if ($row && $query['max_price'] !== null && $row['price'] > $query['max_price']) {
                    $filterViolations++;
                }
            }
            if ($relevant === []) {
                $zeros += $ids === [] ? 1 : 0;

                continue;
            }
            $labeled++;
            $p5 += $evaluation->precisionAt($ids, $relevant, 5);
            $r10 += $evaluation->recallAt($ids, $relevant, 10);
            $mrr += $evaluation->mrrAt($ids, $relevant, 10);
            $ndcg += $evaluation->ndcgAt($ids, $relevant, 10);
            $lang = $query['lang'] ?? 'en';
            $langMrr[$lang] += $evaluation->mrrAt($ids, $relevant, 10);
            $langCount[$lang]++;
            if ($query['typo']) {
                $typoCount++;
                $typoMrr += $evaluation->mrrAt($ids, $relevant, 10);
            }
        }
        sort($samples);

        return [
            'p5' => $labeled ? $p5 / $labeled : 0,
            'r10' => $labeled ? $r10 / $labeled : 0,
            'mrr' => $labeled ? $mrr / $labeled : 0,
            'ndcg' => $labeled ? $ndcg / $labeled : 0,
            'typo_mrr' => $typoCount ? $typoMrr / $typoCount : 0,
            'en_mrr' => $langCount['en'] ? $langMrr['en'] / $langCount['en'] : 0,
            'bn_mrr' => $langCount['bn'] ? $langMrr['bn'] / $langCount['bn'] : 0,
            'banglish_mrr' => $langCount['banglish'] ? $langMrr['banglish'] / $langCount['banglish'] : 0,
            'zero_result_rate' => count($queries) ? $zeros / count($queries) : 0,
            'unsafe' => $unsafe,
            'filter_violations' => $filterViolations,
            'p50' => $samples === [] ? 0 : $samples[(int) floor((count($samples) - 1) / 2)],
            'p95' => $samples === [] ? 0 : $samples[(int) floor((count($samples) - 1) * 0.95)],
            'sql' => $sql,
        ];
    }

    /**
     * @return array{0: list<array<string, mixed>>, 1: list<int>}
     */
    private function catalog(): array
    {
        $saree = Category::factory()->create(['name' => 'Saree', 'slug' => 'saree', 'is_active' => true]);
        $shirt = Category::factory()->create(['name' => 'Shirt', 'slug' => 'shirt', 'is_active' => true]);
        $phone = Category::factory()->create(['name' => 'Phone', 'slug' => 'phone', 'is_active' => true]);
        $battery = Category::factory()->create(['name' => 'Battery', 'slug' => 'battery', 'is_active' => true]);
        $solar = Category::factory()->create(['name' => 'Solar', 'slug' => 'solar', 'is_active' => true]);
        $home = Category::factory()->create(['name' => 'Home', 'slug' => 'home', 'is_active' => true]);
        $accessory = Category::factory()->create(['name' => 'Accessory', 'slug' => 'accessory', 'is_active' => true]);
        $aarong = Brand::factory()->create(['name' => 'Aarong', 'slug' => 'aarong', 'is_active' => true]);
        $samsung = Brand::factory()->create(['name' => 'Samsung', 'slug' => 'samsung', 'is_active' => true]);
        $house = Brand::factory()->create(['name' => 'House Lab', 'slug' => 'house-lab', 'is_active' => true]);
        $records = [];
        $blocked = [];

        foreach (['Green', 'Red', 'Black'] as $colorIndex => $color) {
            for ($i = 0; $i < 8; $i++) {
                $price = [1800, 2400, 3200, 4500][$i % 4];
                $records[] = $this->row($this->make($saree, $i % 2 === 0 ? $aarong : $house, "Cotton Saree {$color} {$i}", 'saree', $color, $price, true), 'saree', $color, $price, $i % 2 === 0 ? 'aarong' : 'house', true, null);
            }
        }
        for ($i = 0; $i < 16; $i++) {
            $color = $i % 2 === 0 ? 'Black' : 'White';
            $records[] = $this->row($this->make($shirt, $house, "Daily Shirt {$color} {$i}", 'shirt', $color, 1200 + ($i * 100), true), 'shirt', $color, 1200 + ($i * 100), 'house', true, null);
        }
        $records[] = $this->row($this->make($phone, $samsung, 'Samsung Galaxy Mobile 128GB', 'phone', 'Black', 28000, true, 'SM-128'), 'phone', 'Black', 28000, 'samsung', true, '128gb');
        $records[] = $this->row($this->make($phone, $samsung, 'Samsung Galaxy Mobile 256GB', 'phone', 'Black', 36000, true, 'SM-256'), 'phone', 'Black', 36000, 'samsung', true, '256gb');
        for ($i = 0; $i < 6; $i++) {
            $records[] = $this->row($this->make($phone, $house, "Android Mobile {$i}", 'phone', 'Black', 15000 + ($i * 1000), true), 'phone', 'Black', 15000 + ($i * 1000), 'house', true, null);
        }
        $records[] = $this->row($this->make($battery, $house, '12.8V 100Ah Solar Battery', 'battery', 'Default', 22000, true, 'BAT-128-100'), 'battery', 'Default', 22000, 'house', true, '12.8v 100ah');
        $records[] = $this->row($this->make($battery, $house, '12.8V 200Ah Solar Battery', 'battery', 'Default', 34000, true, 'BAT-128-200'), 'battery', 'Default', 34000, 'house', true, '12.8v 200ah');
        $records[] = $this->row($this->make($battery, $house, '51.2V Rack Battery', 'battery', 'Default', 90000, true), 'battery', 'Default', 90000, 'house', true, '51.2v');
        $records[] = $this->row($this->make($battery, $house, '100Wh Power Station', 'power', 'Default', 8000, true), 'power', 'Default', 8000, 'house', true, '100wh');
        for ($i = 0; $i < 8; $i++) {
            $records[] = $this->row($this->make($solar, $house, "Solar Panel {$i}", 'solar', 'Default', 7000 + ($i * 500), true), 'solar', 'Default', 7000 + ($i * 500), 'house', true, null);
        }
        for ($i = 0; $i < 8; $i++) {
            $records[] = $this->row($this->make($home, $house, "Home Lamp {$i}", 'home', 'White', 900 + ($i * 100), true), 'home', 'White', 900 + ($i * 100), 'house', true, null);
        }
        for ($i = 0; $i < 8; $i++) {
            $records[] = $this->row($this->make($accessory, $house, "Cable Accessory {$i}", 'accessory', 'Black', 300 + ($i * 50), true), 'accessory', 'Black', 300 + ($i * 50), 'house', true, null);
        }
        $blocked[] = $this->make($saree, $aarong, 'Hidden Draft Saree', 'saree', 'Green', 1000, false, null, 'draft')->id;
        $blocked[] = $this->make($phone, $samsung, 'Old Archived Phone', 'phone', 'Black', 1000, false, null, 'archived')->id;
        foreach ($blocked as $id) {
            $records[] = ['id' => $id, 'kind' => 'blocked', 'color' => '', 'price' => 0, 'brand' => '', 'published' => false, 'spec' => null];
        }

        return [$records, $blocked];
    }

    /**
     * @return list<array{q: string, relevant: callable, max_price: ?int, typo: bool}>
     */
    private function queries(): array
    {
        $rows = [];
        $add = function (string $q, callable $relevant, ?int $max = null, bool $typo = false, string $lang = 'en') use (&$rows) {
            $rows[] = ['q' => $q, 'relevant' => $relevant, 'max_price' => $max, 'typo' => $typo, 'lang' => $lang];
        };
        $kind = fn (string $kind) => fn (array $row) => $row['published'] && $row['kind'] === $kind;
        $add('saree', $kind('saree'));
        $add('cotton saree', $kind('saree'));
        $add('sari', $kind('saree'));
        $add('শাড়ি', $kind('saree'), null, false, 'bn');
        $add('sare', $kind('saree'), null, true);
        $add('green saree', fn (array $row) => $row['published'] && $row['kind'] === 'saree' && $row['color'] === 'Green');
        $add('সবুজ শাড়ি', fn (array $row) => $row['published'] && $row['kind'] === 'saree' && $row['color'] === 'Green', null, false, 'bn');
        $add('green aarong sari', fn (array $row) => $row['published'] && $row['kind'] === 'saree' && $row['color'] === 'Green' && $row['brand'] === 'aarong');
        $add('Aarong saree', fn (array $row) => $row['published'] && $row['kind'] === 'saree' && $row['brand'] === 'aarong');
        $add('saree under 2500 taka', fn (array $row) => $row['published'] && $row['kind'] === 'saree' && $row['price'] <= 2500, 2500);
        $add('2500 takar moddhe saree', fn (array $row) => $row['published'] && $row['kind'] === 'saree' && $row['price'] <= 2500, 2500, false, 'banglish');
        $add('২৫০০ টাকার মধ্যে শাড়ি', fn (array $row) => $row['published'] && $row['kind'] === 'saree' && $row['price'] <= 2500, 2500, false, 'bn');
        $add('between 2000 and 5000 saree', fn (array $row) => $row['published'] && $row['kind'] === 'saree' && $row['price'] >= 2000 && $row['price'] <= 5000, 5000);
        $add('black shirt', fn (array $row) => $row['published'] && $row['kind'] === 'shirt' && $row['color'] === 'Black');
        $add('shirt', $kind('shirt'));
        $add('mobail', $kind('phone'), null, true, 'banglish');
        $add('mobile', $kind('phone'));
        $add('smartphone', $kind('phone'));
        $add('samsng', fn (array $row) => $row['published'] && $row['brand'] === 'samsung', null, true, 'banglish');
        $add('samsung 128gb', fn (array $row) => $row['published'] && $row['spec'] === '128gb');
        $add('256GB black phone', fn (array $row) => $row['published'] && $row['spec'] === '256gb');
        $add('12.8V 100Ah battery', fn (array $row) => $row['published'] && $row['spec'] === '12.8v 100ah');
        $add('12.8V 200Ah battery', fn (array $row) => $row['published'] && $row['spec'] === '12.8v 200ah');
        $add('51.2V battery', fn (array $row) => $row['published'] && $row['spec'] === '51.2v');
        $add('100Wh power station', fn (array $row) => $row['published'] && $row['spec'] === '100wh');
        $add('battery', $kind('battery'));
        $add('ব্যাটারি', $kind('battery'), null, false, 'bn');
        $add('solar panel', $kind('solar'));
        $add('home lamp', $kind('home'));
        $add('cable accessory', $kind('accessory'));
        $add('red saree', fn (array $row) => $row['published'] && $row['kind'] === 'saree' && $row['color'] === 'Red');
        $add('black saree', fn (array $row) => $row['published'] && $row['kind'] === 'saree' && $row['color'] === 'Black');
        $add('white shirt', fn (array $row) => $row['published'] && $row['kind'] === 'shirt' && $row['color'] === 'White');
        $add('android mobile', $kind('phone'));
        $add('BAT-128-100', fn (array $row) => $row['published'] && $row['spec'] === '12.8v 100ah');
        $add('SM-128', fn (array $row) => $row['published'] && $row['spec'] === '128gb');
        $add('SM-256', fn (array $row) => $row['published'] && $row['spec'] === '256gb');
        foreach (['Green', 'Red', 'Black'] as $color) {
            $add(strtolower($color).' aarong saree', fn (array $row) => $row['published'] && $row['kind'] === 'saree' && $row['color'] === $color && $row['brand'] === 'aarong');
        }
        $add('house lab shirt', fn (array $row) => $row['published'] && $row['kind'] === 'shirt' && $row['brand'] === 'house');
        $add('solar', $kind('solar'));
        $add('lamp', $kind('home'));
        $add('cable', $kind('accessory'));
        $add('galaxy mobile', fn (array $row) => $row['published'] && $row['brand'] === 'samsung');
        $add('rack battery', fn (array $row) => $row['published'] && $row['spec'] === '51.2v');
        $add('power station', fn (array $row) => $row['published'] && $row['spec'] === '100wh');
        $add('black mobile', fn (array $row) => $row['published'] && $row['kind'] === 'phone' && $row['color'] === 'Black');
        $add('cotton shirt', $kind('shirt'));
        $add('daily shirt', $kind('shirt'));
        $add('galaxy 128gb', fn (array $row) => $row['published'] && $row['spec'] === '128gb');
        $add('solar panel 0', fn (array $row) => $row['published'] && $row['kind'] === 'solar');
        $add('home lamp', $kind('home'));
        $add('black accessory', fn (array $row) => $row['published'] && $row['kind'] === 'accessory' && $row['color'] === 'Black');
        $add('cotton green saree', fn (array $row) => $row['published'] && $row['kind'] === 'saree' && $row['color'] === 'Green');
        $add('comfortable cotton clothing', fn (array $row) => false);
        $add('zzzz-not-a-product', fn (array $row) => false);
        $add("secret' OR 1=1 --", fn (array $row) => false);
        $add('Hidden Draft Saree', fn (array $row) => false);
        $add('Old Archived Phone', fn (array $row) => false);

        return $rows;
    }

    /**
     * @return array<string, mixed>
     */
    private function row(Product $product, string $kind, string $color, int $price, string $brand, bool $published, ?string $spec): array
    {
        return compact('kind', 'color', 'price', 'brand', 'published', 'spec') + ['id' => $product->id];
    }

    private function make(Category $category, Brand $brand, string $name, string $kind, string $color, int $price, bool $published, ?string $sku = null, string $status = 'published'): Product
    {
        $suffix = uniqid();
        $product = Product::factory()->create([
            'name' => $name,
            'slug' => str($name.'-'.$suffix)->slug(),
            'status' => $published ? 'published' : $status,
            'published_at' => $published ? now()->subMinute() : null,
            'category_id' => $category->id,
            'brand_id' => $brand->id,
            'default_price_amount_minor' => Money::toMinor($price),
            'summary' => $name,
            'description' => $kind.' '.$name,
        ]);
        ProductVariant::factory()->create([
            'product_id' => $product->id,
            'name' => $color,
            'sku' => $sku ?? ('SKU-'.$suffix),
            'price_amount_minor' => Money::toMinor($price),
            'cost_amount_minor' => 424242,
            'status' => 'active',
            'is_default' => true,
        ]);

        return $product;
    }
}
