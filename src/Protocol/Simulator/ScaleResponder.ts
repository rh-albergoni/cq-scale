import { ScaleConfigException } from '../../Exceptions/ScaleConfigException.js';
import { ScaleNotSupportedException } from '../../Exceptions/ScaleNotSupportedException.js';
import { decimalText } from '../Base/CompatNumber.js';
import { ScaleModels, type ScaleModel, type ScaleModelInfo } from '../ScaleModel.js';

/** A state the scale reports instead of (or along with) the weight. */
export type SimulatorState = 'unstable' | 'negative' | 'overload' | 'not-ready';

/**
 * What the simulated scale does. `kg` is always 0 or more: a negative weight is `{ state: 'negative', kg }`.
 * In a state `kg` is the weight the frame carries, when the format has one (default 1.5).
 */
export type SimulatorScenario =
  | { kg: number }
  | { state: SimulatorState; kg?: number }
  | { partial: true; kg?: number }
  | { garbage: true }
  | { silent: true };

// not a whole number: -1, -2 and -10 as a weight collide with the state codes
const DEFAULT_KG = 1.5;
const GARBAGE = '?#~!@%';
const STATE_LABEL: Readonly<Record<SimulatorState, string>> = {
  'unstable': 'instável',
  'negative': 'negativo',
  'overload': 'sobrecarga',
  'not-ready': 'não pronta',
};

/** The weight as the scale writes it: integer units with `decimals` implied, at most `digits` digits. */
class Weight {
  constructor(
    readonly units: number,
    private readonly decimals: number,
    private readonly digits: number,
    private readonly tooBig: () => ScaleConfigException,
  ) {}

  /** Zero padded digits, no separator (`01250`). */
  int(width = this.digits): string {
    const text = String(this.units).padStart(width, '0');
    if (text.length > width) throw this.tooBig();
    return text;
  }

  /** Zero padded with the separator (`01.250`). `width` counts digits only. */
  dec(separator = '.', width = this.digits): string {
    const text = this.int(width);
    const cut = width - this.decimals;
    return this.decimals === 0 ? text : `${text.slice(0, cut)}${separator}${text.slice(cut)}`;
  }

  /** No padding (`1.250`). */
  plain(separator = '.'): string {
    this.int();
    return decimalText(this.units, this.decimals).replace('.', separator);
  }

  /** Another weight `units` away, for the lines of a moving scale. */
  plus(units: number): Weight {
    return new Weight(this.units + units, this.decimals, this.digits, this.tooBig);
  }
}

type Render = (w: Weight) => string;

interface Format {
  /** Decimals the scale shows. */
  decimals: number;
  /** Digits the weight field holds. */
  digits: number;
  weight: Render;
  states: Partial<Record<SimulatorState, Render>>;
}

const STX = '\x02';
const ETX = '\x03';
const CR = '\r';
const CRLF = '\r\n';
const ESC = '\x1b';

const repeat = (render: Render, times: number): Render => (w) => render(w).repeat(times);
const letters = (letter: string, count: number, wrap: (field: string) => string): Render => () => wrap(letter.repeat(count));
/** Lines of a scale still moving: each one a bit heavier, so the last ones never match. */
const moving = (line: Render, count: number): Render => (w) => Array.from({ length: count }, (_, i) => line(w.plus(i))).join('');

// STX PPPPP ETX, the letters fill the field for the states
const stxEtx = (field: string) => `${STX}${field}${ETX}`;
const B_FORMAT: Render = (w) => stxEtx(w.int());
const B_LETTERS = { unstable: letters('I', 5, stxEtx), negative: letters('N', 5, stxEtx), overload: letters('S', 5, stxEtx) };
const b = (decimals: number, states: Format['states'] = B_LETTERS): Format => ({ decimals, digits: 5, weight: B_FORMAT, states });

const toledo2090 = (flag: string): Render => (w) => `${CR}${STX} ${flag} ${w.int()}00000${CR}`;
const toledo2090n = (flag: string): Render => (w) => `${STX} ${flag} ${w.int()}000000${CR}`;
const backtick: Render = (w) => `\`${w.dec()}${CR}`;
const urano = (mark: string, sign = ' '): Render => (w) => `${ESC}B ${mark} PESO:${sign}${w.plain(',')}kg${ESC}E`;
const lucasTec = (gross: Render, tare: Render, net: Render): Render => (w) =>
  `${STX}0000 000001 20/06/05 ${gross(w)} kg B  ${tare(w)} kg T  ${net(w)} kg L${CR}`;
const plain: Render = (w) => w.plain();
const lider = (status: string): Render => (w) => `\x01${w.dec()} ${status}${STX}`;
const mullerFormat: Render = (w) => stxEtx(`+${w.dec()}`);
const ramuzaLetters = (field: string): Render => () => stxEtx(field);
const libratek = (status: string): Render => (w) => `${status},GS,+${w.dec()}kg${CRLF}`;
const wt1000 = (status: string): Render => (w) => `${status},${w.dec()},000.000,${w.dec()}${CRLF}`.repeat(2);
const wt3000 = (status: string): Render => (w) => `${status},NT,+${w.plain().padStart(7)}kg${CRLF}`.repeat(2);
const fm = (status: string, sign = '+'): Render => (w) => `${status},GS,${sign}${w.plain().padStart(8)}  kg${CRLF}`;
const bcs21 = (prefix: string): Render => (w) => `${STX}${prefix}${w.dec()}${CR}`;
const precision = (status: string): Render => (w) => `${status}${w.int()}${CR}`;
const wt27r = (status: string, sign = ' ', field?: string): Render => (w) => {
  const gross = field ?? w.int();
  return `${status}B,g ,B:${sign}${gross},T:000000,L:${sign}${gross}${CRLF}`;
};
const lenke = (status: string): Render => (w) => `${STX}${w.int()}${status}${CR}`;
const truTest = (mark: string): Render => (w) => `[${mark}${w.plain()}]`;
const siciliano = (sign: string): Render => (w) => `${STX}SIC${sign}${w.dec()}kgB${ETX}\x00\n`;
const trentin = (field: Render): Render => (w) => `${STX} ${field(w)}KG ${CRLF}`;
const marel = (field: string) => `${STX}${'X'.repeat(13)}${field.padStart(9)}`;

// Formats from the model docs. Where a doc builds the example only to exercise the parser, the bytes around the weight are inferred
const FORMATS: Readonly<Record<ScaleModel, Format>> = {
  // inferred: the generic family reads a configured position, the Toledo B layout fits position 2/5
  none: b(3),
  generic: b(3),
  marte: b(3),
  filizola: b(3),
  toledo: b(3, { ...B_LETTERS, 'not-ready': letters('C', 5, stxEtx) }),
  digitron: b(2),
  magellan: b(3),
  // inferred: the 1st line is the tail of the previous answer, the 7 weight digits come after the flag
  'toledo-2090': {
    decimals: 3,
    digits: 7,
    weight: toledo2090(' '),
    states: { unstable: toledo2090('x'), negative: toledo2090('r'), overload: toledo2090('s') },
  },
  'toledo-2090n': {
    decimals: 3,
    digits: 6,
    weight: toledo2090n(' '),
    states: { unstable: toledo2090n('x'), negative: toledo2090n('r'), overload: toledo2090n('s') },
  },
  // inferred line layout: one line per measure, the session reads 5 and wants the last 3 equal
  'toledo-2180': { decimals: 3, digits: 5, weight: repeat(backtick, 5), states: { unstable: moving(backtick, 5), negative: repeat((w) => `\`-${w.dec('.', 4)}${CR}`, 5) } },
  'toledo-ti420': { decimals: 3, digits: 5, weight: repeat(backtick, 5), states: { unstable: moving(backtick, 5), negative: repeat((w) => `\`-${w.dec('.', 4)}${CR}`, 5) } },
  urano: { decimals: 2, digits: 6, weight: urano('*'), states: { unstable: urano(' '), negative: urano('*', '-') } },
  'urano-udc': { decimals: 2, digits: 6, weight: urano('*'), states: { unstable: urano(' '), negative: urano('*', '-') } },
  // the ticket line of the doc, repeated: the session reads 4 and wants the last 3 equal
  lucastec: {
    decimals: 2,
    digits: 6,
    weight: repeat(lucasTec(plain, () => '0.00', plain), 4),
    states: {
      unstable: moving(lucasTec(plain, () => '0.00', plain), 4),
      // tare above the gross weight
      negative: repeat(lucasTec(plain, (w) => w.plus(100).plain(), () => '0.00'), 4),
    },
  },
  // inferred: TAB L SP weight kg CR
  magna: { decimals: 3, digits: 6, weight: (w) => `\tL ${w.plain()}kg${CR}`, states: { negative: () => `\tL NNNNkg${CR}` } },
  'digitron-ul': {
    decimals: 1,
    digits: 5,
    weight: (w) => `E${w.dec()}`,
    states: { unstable: () => 'EIIII', negative: () => 'ENNNN', overload: () => 'ESSSS' },
  },
  // inferred: USE-CB2 without a line end, the letters fill the weight field
  'urano-pop': {
    decimals: 3,
    digits: 5,
    weight: (w) => `PESO L:${w.plain(',').padStart(7)}kg`,
    states: { unstable: () => 'PESO L:  IIIIIkg', negative: () => 'PESO L:  NNNNNkg' },
  },
  lider: { decimals: 3, digits: 5, weight: lider('E'), states: { unstable: lider('I') } },
  rinnert: { decimals: 3, digits: 5, weight: mullerFormat, states: B_LETTERS },
  muller: { decimals: 3, digits: 5, weight: mullerFormat, states: { unstable: B_LETTERS.unstable } },
  saturno: {
    decimals: 3,
    digits: 6,
    weight: (w) => `${w.dec(',')}E${CRLF}`,
    // O = oscillating: the scale sends the weight with it
    states: { unstable: (w) => `${w.dec(',')}O${CRLF}`, negative: (w) => `-${w.dec(',', 5)}E${CRLF}`, overload: () => `SSSSSSS${CRLF}` },
  },
  afts: {
    decimals: 3,
    digits: 6,
    weight: (w) => stxEtx([...w.dec()].reverse().join('')),
    states: { unstable: letters('I', 7, stxEtx), negative: letters('N', 7, stxEtx), overload: letters('S', 7, stxEtx) },
  },
  libratek: { decimals: 3, digits: 7, weight: libratek('ST'), states: { unstable: libratek('US'), overload: libratek('OL') } },
  // inferred: only the cut at chars 4–10 is known
  micheletti: { decimals: 3, digits: 6, weight: (w) => stxEtx(`AB${w.dec()}`), states: {} },
  // inferred: only the cut at chars 5–10 is known
  alfa: {
    decimals: 2,
    digits: 6,
    weight: (w) => stxEtx(`ABC${w.int()}`),
    states: { unstable: letters('I', 9, stxEtx), negative: letters('N', 9, stxEtx), overload: letters('S', 9, stxEtx) },
  },
  // the raw integer, the app sets the divisor. Checksum byte inferred (0)
  'toledo-9091': { decimals: 3, digits: 6, weight: (w) => `${STX}"  ${w.int()}000000${CR}\x00`, states: {} },
  'weightech-wt1000': { decimals: 3, digits: 6, weight: wt1000('0'), states: { unstable: wt1000('1') } },
  // inferred: only the 9 chars at 14 after the STX are known
  'marel-cg62xl': {
    decimals: 3,
    digits: 8,
    weight: (w) => marel(w.plain()),
    states: { unstable: () => marel('IIIIIIIII'), negative: () => marel('NNNNNNNNN'), overload: () => marel('SSSSSSSSS') },
  },
  'weightech-wt3000-abs': { decimals: 3, digits: 6, weight: wt3000('ST'), states: { unstable: wt3000('US') } },
  'toledo-bcs21': { decimals: 3, digits: 6, weight: bcs21('S+'), states: { unstable: bcs21('D+'), negative: bcs21('S-') } },
  // inferred: the status of a stable weight is any letter out of the table
  precision: {
    decimals: 3,
    digits: 6,
    weight: precision('B'),
    states: { unstable: precision('A'), negative: precision('H'), 'not-ready': precision('G') },
  },
  'libratek-wt3000ir': {
    decimals: 3,
    digits: 7,
    weight: fm('ST'),
    states: { unstable: fm('US'), negative: fm('OL', '-'), overload: fm('OL') },
  },
  'weightech-wt27r-eth': {
    decimals: 3,
    digits: 6,
    weight: wt27r('E'),
    states: { unstable: wt27r('I'), negative: wt27r('E', '-'), overload: wt27r('E', ' ', '999999') },
  },
  // inferred: the byte before the CR is not documented
  capital: { decimals: 3, digits: 6, weight: (w) => `E${w.plain().padStart(7)}X${CR}`, states: {} },
  // inferred: the status of a stable weight is any pair out of MP and MN
  'lenke-lk2500': { decimals: 3, digits: 7, weight: lenke('XX'), states: { unstable: lenke('MP'), negative: lenke('MN') } },
  'weigh-tru-test': { decimals: 1, digits: 6, weight: truTest(''), states: { unstable: truTest('U') } },
  // checksum byte inferred (0)
  siciliano: { decimals: 3, digits: 5, weight: siciliano(' '), states: { negative: siciliano('-') } },
  trentin: {
    decimals: 3,
    digits: 6,
    weight: trentin((w) => w.dec()),
    states: { overload: trentin(() => 'OOOOOOO'), 'not-ready': trentin(() => 'MMMMMMM') },
  },
  'weightech-wt3000ir-abs': {
    decimals: 2,
    digits: 7,
    weight: fm('ST'),
    states: { unstable: fm('US'), negative: fm('OL', '-'), overload: fm('OL') },
  },
  ramuza: {
    decimals: 3,
    digits: 6,
    weight: (w) => stxEtx(`+${w.dec(',')}`),
    states: {
      unstable: ramuzaLetters('+III,III'),
      negative: ramuzaLetters('-III,III'),
      overload: ramuzaLetters('+SSS,SSS'),
      'not-ready': ramuzaLetters('CCCCC'),
    },
  },
};

const toBytes = (text: string) => Uint8Array.from(text, (c) => c.charCodeAt(0));
const kgLabel = (kg: number) => String(kg).replace('.', ',');

/** The inverse of the parser: what a scale of the model would send. Pure, no I/O. */
export class ScaleResponder {
  private constructor(
    readonly info: Readonly<ScaleModelInfo>,
    private readonly format: Format,
  ) {}

  static for(model: ScaleModel): ScaleResponder {
    const info = ScaleModels[model];
    if (info === undefined) throw new ScaleConfigException({ reason: `O modelo ${String(model)} não existe.` });
    return new ScaleResponder(info, FORMATS[model]);
  }

  /** States this model's format has. */
  get states(): SimulatorState[] {
    return Object.keys(this.format.states) as SimulatorState[];
  }

  /** The answer bytes. Empty = silence. A state the format lacks is `NOT_SUPPORTED`, a weight it cannot show is `INVALID_CONFIG`. */
  respond(scenario: SimulatorScenario): Uint8Array {
    if ('silent' in scenario) return new Uint8Array(0);
    if ('garbage' in scenario) return toBytes(GARBAGE);
    if ('state' in scenario) {
      const render = this.format.states[scenario.state];
      if (render === undefined) {
        throw new ScaleNotSupportedException({ model: this.info.label, feature: `o estado ${STATE_LABEL[scenario.state]} no simulador` });
      }
      return toBytes(render(this.weight(scenario.kg ?? DEFAULT_KG)));
    }
    const full = toBytes(this.format.weight(this.weight(scenario.kg ?? DEFAULT_KG)));
    return 'partial' in scenario ? full.slice(0, Math.floor(full.length / 2)) : full;
  }

  private weight(kg: number): Weight {
    if (!Number.isFinite(kg) || kg < 0) throw new ScaleConfigException({ reason: 'O peso do simulador precisa ser um número a partir de zero.' });
    const { decimals, digits } = this.format;
    const scaled = kg * 10 ** decimals;
    const units = Math.round(scaled);
    const tooBig = () =>
      new ScaleConfigException({
        reason: `A balança ${this.info.label} não mostra ${kgLabel(kg)} kg. Ela mostra até ${decimals} casas e ${digits} dígitos.`,
      });
    // the scale never rounds: a weight with more decimals than it shows is refused
    if (Math.abs(scaled - units) > 1e-6) throw tooBig();
    return new Weight(units, decimals, digits, tooBig);
  }
}
