/** Result of one reading. Compare by value (`'ok'`), never by position. */
export const WeightStatus = {
  /** Valid weight, 0 included (empty plate). */
  OK: 'ok',
  UNSTABLE: 'unstable',
  NEGATIVE: 'negative',
  OVERLOAD: 'overload',
  /** Zero capture or calibration error. */
  NOT_READY: 'not-ready',
  /** Nothing arrived in time. */
  NO_RESPONSE: 'no-response',
  /** Bytes arrived but they are not a frame of the model. */
  INVALID: 'invalid',
} as const;

export type WeightStatus = (typeof WeightStatus)[keyof typeof WeightStatus];
