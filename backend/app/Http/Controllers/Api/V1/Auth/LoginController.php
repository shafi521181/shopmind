<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Actions\Auth\LoginUserAction;
use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Resources\UserResource;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

class LoginController extends Controller
{
    public function __invoke(LoginRequest $request, LoginUserAction $login): JsonResponse
    {
        $data = $request->validated();

        $user = $login->execute($request, [
            'email' => $data['email'],
            'password' => $data['password'],
            'remember' => (bool) ($data['remember'] ?? false),
            'expected_type' => $data['portal'] ?? null,
        ]);

        return ApiResponse::data(new UserResource($user));
    }
}
