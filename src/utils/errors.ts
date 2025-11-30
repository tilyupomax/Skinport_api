export class DomainError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number = 400,
    public readonly code: string = 'DOMAIN_ERROR'
  ) {
    super(message);
    this.name = 'DomainError';
  }
}

export class NotFoundError extends DomainError {
  constructor(message: string, code = 'NOT_FOUND') {
    super(message, 404, code);
    this.name = 'NotFoundError';
  }
}

export class ValidationError extends DomainError {
  constructor(message: string, code = 'VALIDATION_ERROR') {
    super(message, 400, code);
    this.name = 'ValidationError';
  }
}

export class ConflictError extends DomainError {
  constructor(message: string, code = 'CONFLICT') {
    super(message, 409, code);
    this.name = 'ConflictError';
  }
}

export class InsufficientBalanceError extends DomainError {
  constructor(message = 'Insufficient balance', code = 'INSUFFICIENT_BALANCE') {
    super(message, 402, code);
    this.name = 'InsufficientBalanceError';
  }
}
export class ExternalServiceError extends DomainError {
  constructor(message: string, code = 'EXTERNAL_SERVICE_ERROR', statusCode = 502) {
    super(message, statusCode, code);
    this.name = 'ExternalServiceError';
  }
}