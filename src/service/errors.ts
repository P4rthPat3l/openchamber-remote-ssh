import type { ErrorCode } from '../contract.ts';

export class ServiceError extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string,
    /** Messages by form field, for `BAD_FIELD`. */
    readonly fields?: Record<string, string>,
  ) {
    super(message);
  }
}

export const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));
