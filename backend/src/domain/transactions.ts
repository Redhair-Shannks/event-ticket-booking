/**
 * Runs a unit of work atomically: either every write inside it is kept or
 * none is. `work` must be synchronous.
 */
export interface TransactionRunner {
  run<T>(work: () => T): T;
}
