<?php

namespace App\Http\Controllers\Api\V1\B2b;

use App\Http\Controllers\Controller;
use App\Models\Rfq;
use App\Models\User;
use App\Services\B2b\RfqService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RfqController extends Controller
{
    public function __construct(
        private readonly RfqService $rfqs,
    ) {}

    public function index(): JsonResponse
    {
        return ApiResponse::data(
            Rfq::query()->with(['company', 'assignee', 'lines'])->latest('id')->limit(100)->get()
        );
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'company_id' => ['required', 'integer', 'exists:companies,id'],
            'company_contact_id' => ['nullable', 'integer', 'exists:company_contacts,id'],
            'notes' => ['nullable', 'string'],
            'buyer_po_reference' => ['nullable', 'string', 'max:120'],
            'priority' => ['nullable', 'string', 'in:low,normal,high'],
            'lines' => ['required', 'array', 'min:1'],
            'lines.*.product_id' => ['nullable', 'integer', 'exists:products,id'],
            'lines.*.product_variant_id' => ['nullable', 'integer', 'exists:product_variants,id'],
            'lines.*.description' => ['nullable', 'string'],
            'lines.*.quantity' => ['required', 'integer', 'min:1'],
        ]);

        return ApiResponse::data($this->rfqs->submit($data, $request->user()), 201);
    }

    public function show(Rfq $rfq): JsonResponse
    {
        return ApiResponse::data($rfq->load(['company', 'contact', 'assignee', 'lines', 'quotations']));
    }

    public function assign(Request $request, Rfq $rfq): JsonResponse
    {
        $data = $request->validate([
            'assigned_to' => ['required', 'integer', 'exists:users,id'],
        ]);

        $assignee = User::query()->findOrFail($data['assigned_to']);

        return ApiResponse::data($this->rfqs->assign($rfq, $assignee, $request->user()));
    }
}
