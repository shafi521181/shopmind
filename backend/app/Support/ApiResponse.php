<?php

namespace App\Support;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Http\Resources\Json\ResourceCollection;

final class ApiResponse
{
    public static function data(mixed $data, int $status = 200, array $meta = []): JsonResponse
    {
        if ($data instanceof ResourceCollection || $data instanceof JsonResource) {
            $payload = $data->response()->getData(true);
            if ($meta !== []) {
                $payload['meta'] = array_merge($payload['meta'] ?? [], $meta);
            }

            return response()->json($payload, $status);
        }

        $payload = ['data' => $data];
        if ($meta !== []) {
            $payload['meta'] = $meta;
        }

        return response()->json($payload, $status);
    }

    public static function message(string $message, int $status = 200, array $extra = []): JsonResponse
    {
        return response()->json(array_merge(['message' => $message], $extra), $status);
    }
}
