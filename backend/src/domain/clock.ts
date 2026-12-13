/**
 * Source of the current time. Injected wherever a rule depends on "now"
 * (e.g. no booking past events) so tests can control time.
 */
export interface Clock {
  now(): Date;
}

export const systemClock: Clock = {
  now: () => new Date(),
};
