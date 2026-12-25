export abstract class ClientError extends Error {
  abstract readonly statusCode: number;

  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

export class BadRequestError extends ClientError {
  readonly statusCode = 400;
}

export class UnauthorizedError extends ClientError {
  readonly statusCode = 401;
}

export class ForbiddenError extends ClientError {
  readonly statusCode = 403;
}

export class NotFoundError extends ClientError {
  readonly statusCode = 404;
}

export class ConflictError extends ClientError {
  readonly statusCode = 409;
}
