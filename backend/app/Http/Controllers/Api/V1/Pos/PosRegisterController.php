<?php

namespace App\Http\Controllers\Api\V1\Pos;

use App\Http\Controllers\Controller;
use App\Models\PosRegister;
use App\Models\PosShift;
use App\Services\Pos\PosRegisterService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PosRegisterController extends Controller
{
    public function __construct(
        private readonly PosRegisterService $registers,
    ) {}

    public function index(): JsonResponse
    {
        return ApiResponse::data(PosRegister::query()->with('warehouse')->latest('id')->get());
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:32', 'unique:pos_registers,code'],
            'name' => ['required', 'string', 'max:120'],
            'warehouse_id' => ['nullable', 'integer', 'exists:warehouses,id'],
            'status' => ['nullable', 'string', 'in:active,inactive'],
        ]);

        return ApiResponse::data($this->registers->createRegister($data, $request->user()), 201);
    }

    public function openShift(Request $request, PosRegister $register): JsonResponse
    {
        $data = $request->validate([
            'opening_float_amount_minor' => ['nullable', 'integer', 'min:0'],
        ]);

        return ApiResponse::data(
            $this->registers->openShift($register, $request->user(), (int) ($data['opening_float_amount_minor'] ?? 0)),
            201
        );
    }

    public function closeShift(Request $request, PosShift $shift): JsonResponse
    {
        $data = $request->validate([
            'counted_cash_amount_minor' => ['required', 'integer', 'min:0'],
            'notes' => ['nullable', 'string'],
        ]);

        return ApiResponse::data($this->registers->closeShift($shift, $data, $request->user()));
    }

    public function showShift(PosShift $shift): JsonResponse
    {
        return ApiResponse::data($shift->load(['register', 'sales', 'opener', 'closer']));
    }

    public function listShifts(Request $request): JsonResponse
    {
        $query = PosShift::query()->with('register')->latest('id');
        if ($request->filled('register_id')) {
            $query->where('pos_register_id', $request->integer('register_id'));
        }
        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        return ApiResponse::data($query->paginate(25));
    }

    public function listSales(Request $request): JsonResponse
    {
        $query = \App\Models\PosSale::query()->with(['shift', 'order:id,order_number'])->latest('id');
        if ($request->filled('q')) {
            $term = trim((string) $request->query('q'));
            $query->where(function ($q) use ($term) {
                $q->where('receipt_number', $term)
                    ->orWhere('pos_sale_ref', $term)
                    ->orWhereHas('order', fn ($o) => $o->where('order_number', $term));
            });
        }
        if ($request->filled('status')) {
            $query->where('status', (string) $request->query('status'));
        }
        if ($request->filled('pos_shift_id')) {
            $query->where('pos_shift_id', $request->integer('pos_shift_id'));
        }
        if ($request->filled('register_id')) {
            $query->whereHas('shift', fn ($q) => $q->where('pos_register_id', $request->integer('register_id')));
        }

        return ApiResponse::data($query->paginate(25));
    }
}
