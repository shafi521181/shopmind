<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Actions\Auth\LogoutUserAction;
use App\Http\Controllers\Controller;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LogoutController extends Controller
{
    public function __invoke(Request $request, LogoutUserAction $logout): JsonResponse
    {
        $logout->execute($request);

        return ApiResponse::message('Logged out.');
    }
}
