import type { ScaleErrorCode } from './ScaleErrorCode.js';
import type { WeightStatus } from './WeightStatus.js';

export type ScaleMessageParams = Record<string, string | number>;

/** pt-BR text for the operator: short, says what to do, never a semicolon. */
export const ScaleMessages = {
  status: {
    'ok': 'Peso lido.',
    'unstable': 'Balança instável. Espere o peso parar.',
    'negative': 'Peso negativo. Zere a balança.',
    'overload': 'Peso acima do limite da balança.',
    'not-ready': 'Balança ainda não está pronta. Espere alguns segundos.',
    'no-response': 'A balança não respondeu. Confira o cabo, a porta e se ela está ligada.',
    'invalid': 'Resposta da balança não reconhecida. Confira o modelo e a velocidade da porta.',
  } satisfies Record<WeightStatus, string>,
  /** `ok` with 0 kg: the scale does not tell an empty plate from noise. */
  emptyPlate: 'Coloque o produto na balança.',
  errors: {
    INVALID_CONFIG: 'Configuração da balança inválida. :reason',
    PORT_NOT_FOUND: 'A porta :port não foi encontrada. Confira o nome da porta e o cabo.',
    PORT_BUSY: 'A porta :port está em uso por outro programa. Feche o outro programa e tente de novo.',
    PORT_INVALID: 'A porta :port não é válida. Use, por exemplo, COM1, /dev/ttyUSB0 ou TCP:192.168.0.10:4001.',
    PORT_CLOSED: 'A porta :port está fechada. Abra a porta e tente de novo.',
    DEPENDENCY_MISSING: 'Falta o pacote :pkg para usar :feature. Instale com npm install :pkg.',
    DEPENDENCY_LOAD_FAILED: 'O pacote :pkg está instalado, mas não carregou (:reason). Reinstale ou recompile para esta versão do Node ou do Electron.',
    NOT_SUPPORTED: 'A balança :model não aceita :feature.',
    CANCELLED: 'Leitura da balança cancelada.',
  } satisfies Record<ScaleErrorCode, string>,
} as const;

/** Replaces each `:name` with `params.name`. Unknown names stay as they are. */
export function formatMessage(template: string, params: ScaleMessageParams = {}): string {
  return template.replace(/:([A-Za-z]\w*)/g, (match, key: string) =>
    Object.hasOwn(params, key) ? String(params[key]) : match,
  );
}
