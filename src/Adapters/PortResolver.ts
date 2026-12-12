import { ScalePortException } from '../Exceptions/ScalePortException.js';
import { ScaleModels } from '../Protocol/ScaleModel.js';

export type ScalePortKind = 'serial' | 'tcp' | 'sim';

export interface ResolvedPort {
  kind: ScalePortKind;
  /** What the transport opens: the serial path, `host:port` or the simulated model (a known model name). */
  path: string;
  /** Normalized name, the port queue key (`\\.\com3` and `COM3` are the same port). */
  id: string;
  host?: string;
  tcpPort?: number;
}

const invalid = (port: string) => new ScalePortException('PORT_INVALID', { port });

// colchetes para IPv6, porta obrigatória: balança em rede não tem porta padrão
function parseTcp(port: string, rest: string): ResolvedPort {
  const ipv6 = /^\[([^\]]+)\]:(\d+)$/.exec(rest);
  const plain = /^([^:[\]]+):(\d+)$/.exec(rest);
  const match = ipv6 ?? plain;
  const tcpPort = Number(match?.[2]);
  if (!match || tcpPort < 1 || tcpPort > 65535) throw invalid(port);
  const host = match[1]!.toLowerCase();
  const hostPart = ipv6 ? `[${host}]` : host;
  return { kind: 'tcp', path: `${hostPart}:${tcpPort}`, id: `TCP:${hostPart}:${tcpPort}`, host, tcpPort };
}

/** Port text → transport kind. Pure, no I/O. Unknown text = `PORT_INVALID`. */
export const PortResolver = {
  resolve(input: string): ResolvedPort {
    const port = input.trim();
    const upper = port.toUpperCase();

    const com = /^(?:\\\\\.\\)?(COM\d+)$/.exec(upper);
    if (com) return { kind: 'serial', path: port.startsWith('\\') ? `\\\\.\\${com[1]}` : com[1]!, id: com[1]! };
    if (/^\/dev\/\S+$/.test(port)) return { kind: 'serial', path: port, id: port };
    if (upper.startsWith('TCP:')) return parseTcp(port, port.slice(4));
    const model = upper.startsWith('SIM:') ? port.slice(4).trim().toLowerCase() : '';
    if (Object.hasOwn(ScaleModels, model)) return { kind: 'sim', path: model, id: `SIM:${model}` };
    throw invalid(port);
  },
};
