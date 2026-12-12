import type { WeightReading } from '../Protocol/WeightReading.js';

// balança desligada: uma falta pode ser ruído, duas seguidas não
const SILENCES_TO_GIVE_UP = 2;

/** Decides, reading by reading, when `readStable` stops. Time and cancel stay with the session. */
export class StablePolicy {
  private sameInARow = 0;
  private lastKgText: string | null = null;
  private silencesInARow = 0;

  constructor(private readonly samples: number) {}

  /** `true` = stop and hand this reading to the app. */
  shouldStop(reading: WeightReading): boolean {
    this.silencesInARow = reading.status === 'no-response' ? this.silencesInARow + 1 : 0;
    if (reading.status === 'negative' || reading.status === 'overload') return true;
    if (this.silencesInARow >= SILENCES_TO_GIVE_UP) return true;

    // 0 kg conta como prato vazio: espera alguém pôr o produto até o tempo acabar
    if (reading.status !== 'ok' || reading.kg === 0) {
      this.sameInARow = 0;
      this.lastKgText = null;
      return false;
    }
    this.sameInARow = reading.kgText === this.lastKgText ? this.sameInARow + 1 : 1;
    this.lastKgText = reading.kgText;
    return this.sameInARow >= this.samples;
  }
}
