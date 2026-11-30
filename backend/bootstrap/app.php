<?php

use App\Exceptions\DomainException;
use App\Http\Middleware\AssignCorrelationId;
use App\Http\Middleware\ProfileApiRequest;
use App\Http\Middleware\EnsureAccountIsActive;
use App\Http\Middleware\EnsureCustomer;
use App\Http\Middleware\EnsureStaff;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Support\Env;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

// putenv() is process-global. Apache on Windows runs PHP in one threaded process,
// so concurrent requests were overwriting DB_* and Sanctum looked up tokens on the
// wrong connection (401, or a sqlite 500). $_ENV and $_SERVER stay per-thread.
Env::disablePutenv();

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
        apiPrefix: 'api',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->statefulApi();

        $middleware->api(prepend: [
            AssignCorrelationId::class,
            ProfileApiRequest::class,
        ]);

        $middleware->alias([
            'account.active' => EnsureAccountIsActive::class,
            'customer' => EnsureCustomer::class,
            'staff' => EnsureStaff::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(function (Request $request, \Throwable $e): bool {
            return $request->is('api/*') || $request->expectsJson();
        });

        $exceptions->render(function (DomainException $e, Request $request) {
            return $e->render($request);
        });

        $exceptions->render(function (ValidationException $e, Request $request) {
            if (! $request->is('api/*')) {
                return null;
            }

            return response()->json([
                'message' => $e->getMessage(),
                'errors' => $e->errors(),
            ], $e->status);
        });

        $exceptions->render(function (AuthenticationException $e, Request $request) {
            if (! $request->is('api/*')) {
                return null;
            }

            return response()->json([
                'message' => 'Unauthenticated.',
            ], 401);
        });

        $exceptions->render(function (AuthorizationException $e, Request $request) {
            if (! $request->is('api/*')) {
                return null;
            }

            return response()->json([
                'message' => 'This action is unauthorized.',
                'code' => 'forbidden',
            ], 403);
        });

        $exceptions->render(function (\Throwable $e, Request $request) {
            if (! $request->is('api/*')) {
                return null;
            }

            $status = $e instanceof HttpExceptionInterface
                ? $e->getStatusCode()
                : 500;

            $payload = [
                'message' => $status === 500 && ! config('app.debug')
                    ? 'Server Error'
                    : ($e->getMessage() !== '' ? $e->getMessage() : 'Server Error'),
            ];

            if (config('app.debug') && $status === 500) {
                $payload['exception'] = class_basename($e);
            }

            return response()->json($payload, $status);
        });
    })->create();
