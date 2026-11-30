<?php

namespace App\Exceptions;

class AccountInactiveException extends DomainException
{
    public function __construct(string $message = 'This account is not active.')
    {
        parent::__construct($message, 403, 'account_inactive');
    }
}
