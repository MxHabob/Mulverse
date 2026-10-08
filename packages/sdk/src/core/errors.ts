/**
 * Standardized Enterprise API Error types for Mulverse Client SDK.
 */

export class MulverseApiError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly rawError?: unknown;

  constructor(message: string, statusCode: number, code: string = "API_ERROR", rawError?: unknown) {
    super(message);
    this.name = "MulverseApiError";
    this.statusCode = statusCode;
    this.code = code;
    this.rawError = rawError;

    // Restore prototype chain
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class ValidationError extends MulverseApiError {
  constructor(message: string, rawError?: unknown) {
    super(message, 400, "VALIDATION_ERROR", rawError);
    this.name = "ValidationError";
  }
}

export class UnauthorizedError extends MulverseApiError {
  constructor(message: string = "Unauthorized request", rawError?: unknown) {
    super(message, 401, "UNAUTHORIZED", rawError);
    this.name = "UnauthorizedError";
  }
}

export class ForbiddenError extends MulverseApiError {
  constructor(message: string = "Access forbidden", rawError?: unknown) {
    super(message, 403, "FORBIDDEN", rawError);
    this.name = "ForbiddenError";
  }
}

export class NotFoundError extends MulverseApiError {
  constructor(message: string = "Resource not found", rawError?: unknown) {
    super(message, 404, "NOT_FOUND", rawError);
    this.name = "NotFoundError";
  }
}

export class ConflictError extends MulverseApiError {
  constructor(message: string = "Resource conflict", rawError?: unknown) {
    super(message, 409, "CONFLICT", rawError);
    this.name = "ConflictError";
  }
}

export class NetworkTimeoutError extends MulverseApiError {
  constructor(message: string = "Request timed out") {
    super(message, 408, "TIMEOUT");
    this.name = "NetworkTimeoutError";
  }
}
