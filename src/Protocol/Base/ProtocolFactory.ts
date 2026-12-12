import { ScaleConfigException } from '../../Exceptions/ScaleConfigException.js';
import { Afts } from '../Models/Afts.js';
import { Alfa } from '../Models/Alfa.js';
import { Capital } from '../Models/Capital.js';
import { Digitron } from '../Models/Digitron.js';
import { DigitronUl } from '../Models/DigitronUl.js';
import { Filizola } from '../Models/Filizola.js';
import { Generic } from '../Models/Generic.js';
import { Lenke } from '../Models/Lenke.js';
import { Libratek } from '../Models/Libratek.js';
import { LibratekWt3000ir } from '../Models/LibratekWt3000ir.js';
import { Lider } from '../Models/Lider.js';
import { LucasTec } from '../Models/LucasTec.js';
import { Magellan } from '../Models/Magellan.js';
import { Magna } from '../Models/Magna.js';
import { Marel } from '../Models/Marel.js';
import { Micheletti } from '../Models/Micheletti.js';
import { MullerRinnert } from '../Models/MullerRinnert.js';
import { Precision } from '../Models/Precision.js';
import { Ramuza } from '../Models/Ramuza.js';
import { Saturno } from '../Models/Saturno.js';
import { Siciliano } from '../Models/Siciliano.js';
import { Toledo } from '../Models/Toledo.js';
import { Toledo2090 } from '../Models/Toledo2090.js';
import { Toledo2090N } from '../Models/Toledo2090N.js';
import { Toledo2180 } from '../Models/Toledo2180.js';
import { Toledo9091 } from '../Models/Toledo9091.js';
import { ToledoBcs21 } from '../Models/ToledoBcs21.js';
import { Trentin } from '../Models/Trentin.js';
import { Urano } from '../Models/Urano.js';
import { UranoPop } from '../Models/UranoPop.js';
import { WeightechWt1000 } from '../Models/WeightechWt1000.js';
import { WeightechWt27rEth } from '../Models/WeightechWt27rEth.js';
import { WeightechWt3000Abs } from '../Models/WeightechWt3000Abs.js';
import { WeightechWt3000irAbs } from '../Models/WeightechWt3000irAbs.js';
import { WeighTruTest } from '../Models/WeighTruTest.js';
import { ScaleModels, type ScaleModel, type ScaleModelInfo } from '../ScaleModel.js';
import type { ScalePosition } from './GenericParser.js';
import type { ProtocolOptions, ScaleProtocolBase } from './ScaleProtocolBase.js';

type ProtocolClass = new (info: Readonly<ScaleModelInfo>, options: ProtocolOptions) => ScaleProtocolBase;

const PROTOCOLS: Readonly<Record<ScaleModel, ProtocolClass>> = {
  none: Generic,
  generic: Generic,
  marte: Generic,
  toledo: Toledo,
  'toledo-2090': Toledo2090,
  'toledo-2090n': Toledo2090N,
  'toledo-2180': Toledo2180,
  'toledo-ti420': Toledo2180,
  'toledo-9091': Toledo9091,
  'toledo-bcs21': ToledoBcs21,
  filizola: Filizola,
  digitron: Digitron,
  'digitron-ul': DigitronUl,
  magellan: Magellan,
  ramuza: Ramuza,
  muller: MullerRinnert,
  rinnert: MullerRinnert,
  libratek: Libratek,
  'libratek-wt3000ir': LibratekWt3000ir,
  'weightech-wt3000ir-abs': WeightechWt3000irAbs,
  'weightech-wt3000-abs': WeightechWt3000Abs,
  'weightech-wt1000': WeightechWt1000,
  'weightech-wt27r-eth': WeightechWt27rEth,
  urano: Urano,
  'urano-udc': Urano,
  'urano-pop': UranoPop,
  lucastec: LucasTec,
  siciliano: Siciliano,
  magna: Magna,
  lider: Lider,
  'lenke-lk2500': Lenke,
  precision: Precision,
  afts: Afts,
  alfa: Alfa,
  micheletti: Micheletti,
  'marel-cg62xl': Marel,
  capital: Capital,
  saturno: Saturno,
  trentin: Trentin,
  'weigh-tru-test': WeighTruTest,
};

/** Model name → a new parser instance (one per scale, state is not shared). */
export function createProtocol(model: ScaleModel, options: ProtocolOptions = {}): ScaleProtocolBase {
  const info = ScaleModels[model];
  if (info === undefined) throw new ScaleConfigException({ reason: `O modelo ${String(model)} não existe.` });

  const protocol = new PROTOCOLS[model](info, options);
  // the position comes after the model, so a model default never wins over the config
  if (options.position !== undefined) protocol.position = checkedPosition(options.position);
  return protocol;
}

function checkedPosition(position: ScalePosition): ScalePosition {
  const { start, length } = position;
  if (!Number.isInteger(start) || !Number.isInteger(length) || start < 0 || length < 0) {
    throw new ScaleConfigException({ reason: 'A posição do peso precisa de início e tamanho inteiros, a partir de 0.' });
  }
  return { start, length };
}
