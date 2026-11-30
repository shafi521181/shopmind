<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Actions\Auth\LogoutUserAction;
use App\Actions\Auth\RevokeUserSessionsAction;
use App\Http\Controllers\Controller;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SessionController extends Controller
{
    public function revokeOthers(Request $request, RevokeUserSessionsAction $revoke): JsonResponse
    {
        $revoke->execute($request->user(), $request, all: false);

        return ApiResponse::message('Other sessions revoked.');
    }

    public function revokeAll(
        Request $request,
        RevokeUserSessionsAction $revoke,
        LogoutUserAction $logout,
    ): JsonResponse {
        $revoke->execute($request->user(), $request, all: true);
        $logout->execute($request);

        return ApiResponse::message('All sessions revoked.');
    }
}
