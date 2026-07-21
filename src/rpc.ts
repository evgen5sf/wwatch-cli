export type RpcOptions = {
  url: string;
  timeoutMs?: number;
};

export type RpcEnvelope = {
  result?: unknown;
  error?: { code?: number; message?: string };
};

export class RpcError extends Error {
  code: number;

  constructor(message: string, code: number) {
    super(message);
    this.name = 'RpcError';
    this.code = code;
  }
}

export function parseHexQuantity(value: unknown): bigint {
  if (typeof value !== 'string' || !/^0x[0-9a-fA-F]+$/.test(value)) {
    throw new RpcError('invalid hex quantity', -32700);
  }
  return BigInt(value);
}

export function formatWei(value: bigint): string {
  return value.toString(10);
}

async function call(
  options: RpcOptions,
  method: string,
  params: unknown[],
  fetchImpl: typeof fetch,
): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 5000);
  try {
    const response = await fetchImpl(options.url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new RpcError(`http ${response.status}`, response.status);
    }
    const envelope = (await response.json()) as RpcEnvelope;
    if (envelope.error) {
      throw new RpcError(envelope.error.message ?? 'rpc error', envelope.error.code ?? -32000);
    }
    return envelope.result;
  } finally {
    clearTimeout(timer);
  }
}

export async function getBalance(
  options: RpcOptions,
  address: string,
  fetchImpl: typeof fetch = fetch,
): Promise<bigint> {
  const result = await call(options, 'eth_getBalance', [address, 'latest'], fetchImpl);
  return parseHexQuantity(result);
}

export async function getBlockNumber(
  options: RpcOptions,
  fetchImpl: typeof fetch = fetch,
): Promise<number> {
  const result = await call(options, 'eth_blockNumber', [], fetchImpl);
  return Number(parseHexQuantity(result));
}
