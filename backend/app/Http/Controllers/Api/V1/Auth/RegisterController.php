<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Actions\Auth\LoginUserAction;
use App\Actions\Auth\RegisterCustomerAction;
use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\RegisterRequest;
use App\Http\Resources\UserResource;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

class RegisterController extends Controller
{
    public function __invoke(
        RegisterRequest $request,
        RegisterCustomerAction $register,
        LoginUserAction $login,
    ): JsonResponse {
        $user = $register->execute($request->validated());

        $login->execute($request, [
            'email' => $user->email,
            'password' => $request->validated('password'),
            'remember' => false,
            'expected_type' => 'customer',
        ]);

        return ApiResponse::data(new UserResource($user->fresh()), 201);
    }
}
