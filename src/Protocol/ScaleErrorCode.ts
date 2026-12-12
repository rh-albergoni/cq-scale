/** Stable error code. Compare errors by `error.code`, never `instanceof` (each entry point has its own copy). */
export const ScaleErrorCode = {
  INVALID_CONFIG: 'INVALID_CONFIG',
  PORT_NOT_FOUND: 'PORT_NOT_FOUND',
  PORT_BUSY: 'PORT_BUSY',
  PORT_INVALID: 'PORT_INVALID',
  PORT_CLOSED: 'PORT_CLOSED',
  DEPENDENCY_MISSING: 'DEPENDENCY_MISSING',
  DEPENDENCY_LOAD_FAILED: 'DEPENDENCY_LOAD_FAILED',
  NOT_SUPPORTED: 'NOT_SUPPORTED',
  CANCELLED: 'CANCELLED',
} as const;

export type ScaleErrorCode = (typeof ScaleErrorCode)[keyof typeof ScaleErrorCode];
