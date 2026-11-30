<?php

namespace App\Services\Ai;

use App\Models\AiSession;

class BuyingAdviceService
{
    public function __construct(
        private readonly RecommendationService $recommendations,
    ) {}

    /**
     * @param  array{budget_minor?: int|null, preferences?: array<string, mixed>}  $options
     * @return array<string, mixed>
     */
    public function advise(AiSession $session, string $query, array $options = []): array
    {
        $recs = $this->recommendations->recommend($session, $query, [
            'budget_minor' => $options['budget_minor'] ?? null,
        ]);

        $locale = $session->locale ?? 'en';
        $advice = $locale === 'bn'
            ? 'শুধু ক্যাটালগে থাকা এবং বাজেটের মধ্যে থাকা পণ্যগুলো বিবেচনা করুন। স্টক/ওয়ারেন্টি AI থেকে অনুমান করা হয়নি।'
            : 'Consider only published catalog products that match your budget. Stock and warranty are not inferred by AI.';

        if ($recs['recommendations'] === []) {
            $advice = $locale === 'bn'
                ? 'আপনার শর্ত অনুযায়ী ক্যাটালগে মিল পাওয়া যায়নি। ক্লাসিক সার্চ বা ফিল্টার ব্যবহার করুন।'
                : 'No catalog matches for your constraints. Use classic search or filters as fallback.';
        }

        return [
            'advice' => $advice,
            'recommendations' => $recs['recommendations'],
            'constraints' => $recs['constraints'],
            'actions_forbidden' => [
                'place_order' => true,
                'initiate_payment' => true,
            ],
            'next_steps' => [
                'Browse matched products',
                'Add to cart yourself',
                'Checkout only via authorized user action',
            ],
            'is_sandbox' => $session->is_sandbox,
            'confidence_calibrated' => false,
        ];
    }
}
