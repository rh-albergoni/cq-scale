import { ScaleConfigException } from '../../Exceptions/ScaleConfigException.js';
import type { ScaleProfile } from '../Base/ScaleProtocolBase.js';

/**
 * Every fix, with what it changes and the case that proves it (the docs table comes from here).
 * A new fix = a new entry here, in `BY_PROFILE` when a profile turns it on, and `fixes.has(id)` where it acts.
 */
export const SCALE_FIX_INFO = {
  'FIX-01': { summary: 'Só lê quadro completo. Pedaço ou lixo dá `invalid`', testCase: 'golden 11 e 46, quadro pela metade' },
  'FIX-02': { summary: 'O intérprete nunca lança. O que escapava vira `invalid`', testCase: 'golden 15 (vale em todos os perfis)' },
  'FIX-03': { summary: 'Mantém o sinal: peso negativo vira `negative` com o kg', testCase: 'golden 05, 25, 29, 30, 32, 33, 34, 52' },
  'FIX-04': { summary: 'Preço por quilo acima de 9.999,99 é recusado (o quadro só tem 6 dígitos)', testCase: 'golden 13' },
  'FIX-05': { summary: 'Toledo, Magellan, 2090N e 9091: estado e casas lidos por quadro, checksum conferido', testCase: 'golden 08, 09, 16, 19, 24' },
  'FIX-06': {
    summary: 'Estados que eram lidos como peso: 2090 `x`, Precision com STX, Saturno `O`, Magna `I`, líquido do WT27R, contadora da Digitron UL',
    testCase: 'golden 14, 45, 51, 42, 23 e um quadro do WT27R com tara',
  },
  'FIX-07': { summary: 'Muller não perde o ponto. Libratek aceita espaço depois do sinal', testCase: 'golden 29 e 55' },
  'FIX-08': { summary: 'WT1000 e WT3000 ABS leem um quadro só. O WT3000 ABS lê `US` como instável', testCase: 'golden 34 e 35' },
  'FIX-09': { summary: 'O número aceita `.` e `,` em qualquer região', testCase: 'golden 41, 44, 51 e Magellan com vírgula' },
  'FIX-10': { summary: 'Marte recebe só o `D05`, sem o ENQ antes', testCase: 'pedido do golden 27' },
} as const;

export type ScaleFix = keyof typeof SCALE_FIX_INFO;

export const SCALE_FIXES = Object.keys(SCALE_FIX_INFO) as readonly ScaleFix[];

/** Turns single fixes on (`true`) or off (`false`) over the profile. */
export type ScaleFixOverrides = Partial<Record<ScaleFix, boolean>>;

/** The profile `ScaleLib.make` and `createProtocol` use when none is given (the PDV one). */
export const DEFAULT_PROFILE: ScaleProfile = 'recommended';

/** Holds in every profile, the id only names it (the parser never throws). */
const ALWAYS: readonly ScaleFix[] = ['FIX-02'];

const BY_PROFILE: Readonly<Record<ScaleProfile, readonly ScaleFix[]>> = {
  compat: [],
  recommended: ['FIX-01', 'FIX-03', 'FIX-04', 'FIX-05', 'FIX-06', 'FIX-07', 'FIX-08', 'FIX-09'],
};

export interface ScaleFixRow {
  id: ScaleFix;
  /** Where it is on without the app asking: `always`, `recommended` or `off` (only by `fixes`). */
  defaultOn: 'always' | 'recommended' | 'off';
  summary: string;
  testCase: string;
}

/** One row per fix, in id order, for the docs. */
export function describeFixes(): ScaleFixRow[] {
  return SCALE_FIXES.map((id) => ({
    id,
    defaultOn: ALWAYS.includes(id) ? 'always' : BY_PROFILE.recommended.includes(id) ? 'recommended' : 'off',
    ...SCALE_FIX_INFO[id],
  }));
}

/** The fixes on for `profile` after `overrides` (`undefined` keeps the profile). An unknown id or another value is a config error. */
export function resolveFixes(profile: ScaleProfile, overrides: ScaleFixOverrides = {}): ReadonlySet<ScaleFix> {
  const fixes = new Set(BY_PROFILE[profile]);
  for (const [id, on] of Object.entries(overrides)) {
    if (on === undefined) continue;
    if (!SCALE_FIXES.includes(id as ScaleFix) || typeof on !== 'boolean') {
      throw new ScaleConfigException({ reason: `A correção ${id} não existe ou não está como true ou false.` });
    }
    if (on) fixes.add(id as ScaleFix);
    else fixes.delete(id as ScaleFix);
  }
  return fixes;
}
