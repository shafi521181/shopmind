<?php

namespace App\Exceptions;

class AccountSuspendedException extends DomainException
{
    public function __construct(string $message = 'This account has been suspended.')
    {
        parent::__construct($message, 403, 'account_suspended');
    }
}
