<?php

namespace App\Http\Controllers\Api\V1\B2b;

use App\Http\Controllers\Controller;
use App\Models\Quotation;
use App\Models\Rfq;
use App\Services\B2b\QuotationConversionService;
use App\Services\B2b\QuotationService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class QuotationController extends Controller
{
    public function __construct(
        private readonly QuotationService $quotations,
        private readonly QuotationConversionService $conversion,
    ) {}

    public function index(): JsonResponse
    {
        return ApiResponse::data(
            Quotation::query()->with(['company', 'lines'])->latest('id')->limit(100)->get()
        );
    }

    public function build(Request $request, Rfq $rfq): JsonResponse
    {
        $data = $request->validate([
            'notes' => ['nullable', 'string'],
            'valid_until' => ['nullable', 'date'],
            'lines' => ['nullable', 'array', 'min:1'],
            'lines.*.rfq_line_id' => ['nullable', 'integer'],
            'lines.*.product_variant_id' => ['required_with:lines', 'integer', 'exists:product_variants,id'],
            'lines.*.quantity' => ['required_with:lines', 'integer', 'min:1'],
            'lines.*.unit_price_amount_minor' => ['nullable', 'integer', 'min:0'],
            'lines.*.description' => ['nullable', 'string'],
        ]);

        return ApiResponse::data($this->quotations->buildFromRfq($rfq, $data, $request->user()), 201);
    }

    public function show(Quotation $quotation): JsonResponse
    {
        return ApiResponse::data($quotation->load(['lines', 'company', 'rfq', 'convertedOrder']));
    }

    public function revise(Request $request, Quotation $quotation): JsonResponse
    {
        $data = $request->validate([
            'notes' => ['nullable', 'string'],
            'valid_until' => ['nullable', 'date'],
            'lines' => ['nullable', 'array', 'min:1'],
            'lines.*.product_variant_id' => ['required_with:lines', 'integer', 'exists:product_variants,id'],
            'lines.*.quantity' => ['required_with:lines', 'integer', 'min:1'],
            'lines.*.unit_price_amount_minor' => ['nullable', 'integer', 'min:0'],
            'lines.*.description' => ['nullable', 'string'],
        ]);

        return ApiResponse::data($this->quotations->revise($quotation, $data, $request->user()), 201);
    }

    public function submit(Request $request, Quotation $quotation): JsonResponse
    {
        return ApiResponse::data($this->quotations->submitForApproval($quotation, $request->user()));
    }

    public function approve(Request $request, Quotation $quotation): JsonResponse
    {
        return ApiResponse::data($this->quotations->approve($quotation, $request->user()));
    }

    public function send(Request $request, Quotation $quotation): JsonResponse
    {
        return ApiResponse::data($this->quotations->send($quotation, $request->user()));
    }

    public function accept(Request $request, Quotation $quotation): JsonResponse
    {
        return ApiResponse::data($this->quotations->accept($quotation, $request->user()));
    }

    public function convert(Request $request, Quotation $quotation): JsonResponse
    {
        $data = $request->validate([
            'idempotency_key' => ['nullable', 'string', 'max:120'],
            'warehouse_id' => ['nullable', 'integer', 'exists:warehouses,id'],
            'shipping_method_code' => ['nullable', 'string', 'max:64'],
            'payment_method_code' => ['nullable', 'string', 'max:64'],
            'shipping_amount_minor' => ['nullable', 'integer', 'min:0'],
            'shipping_address' => ['nullable', 'array'],
        ]);

        return ApiResponse::data($this->conversion->convert($quotation, $data, $request->user()), 201);
    }
}
