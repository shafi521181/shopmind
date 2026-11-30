<?php

namespace App\Providers;

use App\Jobs\AssessOrderFraudRisk;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\User;
use App\Observers\CatalogSearchObserver;
use App\Policies\CatalogPolicy;
use App\Policies\UserPolicy;
use App\Services\Otp\LogOtpProvider;
use App\Services\Otp\NullOtpProvider;
use App\Services\Otp\OtpProvider;
use App\Services\Otp\OtpService;
use App\Services\Otp\TwilioOtpProvider;
use App\Services\Search\Vectors\DatabaseProductVectorStore;
use App\Services\Search\Vectors\ProductVectorStore;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\URL;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(OtpProvider::class, function () {
            if (! config('shopmind.otp.enabled')) {
                return new NullOtpProvider;
            }

            return match (config('shopmind.otp.provider')) {
                'twilio' => new TwilioOtpProvider,
                'log' => new LogOtpProvider,
                default => new NullOtpProvider,
            };
        });

        $this->app->singleton(OtpService::class, function ($app) {
            return new OtpService($app->make(OtpProvider::class));
        });

        $this->app->singleton(ProductVectorStore::class, DatabaseProductVectorStore::class);
    }

    public function boot(): void
    {
        Gate::policy(User::class, UserPolicy::class);

        $search = fn () => $this->app->make(CatalogSearchObserver::class);
        Product::saved(fn (Product $product) => $search()->savedProduct($product));
        Product::deleted(fn (Product $product) => $search()->deletedProduct($product));
        Product::restored(fn (Product $product) => $search()->restoredProduct($product));
        ProductVariant::saved(fn (ProductVariant $variant) => $search()->savedVariant($variant));
        ProductVariant::deleted(fn (ProductVariant $variant) => $search()->deletedVariant($variant));
        Category::saved(fn (Category $category) => $search()->savedCategory($category));
        Brand::saved(fn (Brand $brand) => $search()->savedBrand($brand));

        // Advisory fraud assessment only — never rejects orders or mutates payments/inventory.
        Order::created(function (Order $order): void {
            if (! config('shopmind.ai.fraud.enabled', true)) {
                return;
            }
            AssessOrderFraudRisk::dispatch($order->id)->afterCommit();
        });

        Gate::define('accessAdmin', fn (User $user) => $user->hasPermission('admin.access'));
        Gate::define('manageCatalog', [CatalogPolicy::class, 'manage']);

        Password::defaults(function () {
            $rule = Password::min(8)->letters()->mixedCase()->numbers();

            return $this->app->isProduction()
                ? $rule->symbols()->uncompromised()
                : $rule;
        });

        RateLimiter::for('login', function (Request $request) {
            return Limit::perMinute(5)->by(strtolower((string) $request->input('email')).'|'.$request->ip());
        });

        RateLimiter::for('auth', function (Request $request) {
            return Limit::perMinute(10)->by($request->ip());
        });

        RateLimiter::for('otp', function (Request $request) {
            return Limit::perMinute(3)->by($request->ip().'|'.(string) $request->input('phone'));
        });

        RateLimiter::for('order-track', function (Request $request) {
            return Limit::perMinute(8)->by($request->ip());
        });

        RateLimiter::for('catalog-suggest', function (Request $request) {
            return Limit::perMinute(120)->by($request->ip());
        });

        RateLimiter::for('ai', function (Request $request) {
            $perMinute = (int) config('shopmind.ai.limits.requests_per_minute', 20);
            $key = ($request->user()?->id ?? 'guest').'|'.$request->ip();

            return Limit::perMinute($perMinute)->by($key);
        });

        ResetPassword::createUrlUsing(function (object $user, string $token) {
            $base = Config::get('shopmind.frontend_url');

            return $base.'/reset-password?token='.urlencode($token).'&email='.urlencode($user->getEmailForPasswordReset());
        });

        VerifyEmail::createUrlUsing(function (object $notifiable) {
            return URL::temporarySignedRoute(
                'api.v1.auth.verification.verify',
                Carbon::now()->addMinutes(60),
                [
                    'id' => $notifiable->getKey(),
                    'hash' => sha1($notifiable->getEmailForVerification()),
                ]
            );
        });
    }
}
