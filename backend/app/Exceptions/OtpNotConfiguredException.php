<?php

namespace App\Exceptions;

class OtpNotConfiguredException extends DomainException
{
    public function __construct(string $message = 'Mobile OTP is not available.')
    {
        parent::__construct($message, 503, 'otp_not_configured');
    }
}
