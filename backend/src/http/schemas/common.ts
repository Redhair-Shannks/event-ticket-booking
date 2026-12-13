import { z } from 'zod';

/** A whole number ≥ 1, reporting `message` for every kind of invalid input. */
export const positiveWholeNumber = (message: string) =>
  z.number({ error: message }).int({ error: message }).min(1, { error: message });
