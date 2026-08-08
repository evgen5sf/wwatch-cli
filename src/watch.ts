import { formatWei, getBalance, getBlockNumber, type RpcOptions } from './rpc.ts';
import { encodeRecord, type BalanceRecord } from './jsonl.ts';

export type WatchOptions = {
  address: string;
  rpcUrl: string;
  intervalMs: number;
  once: boolean;
  stdout: (chunk: string) => void;
  now: () => Date;
};

export type WatchDeps = {
  getBalance: (options: RpcOptions, address: string) => Promise<bigint>;
  getBlockNumber: (options: RpcOptions) => Promise<number>;
  sleep: (ms: number) => Promise<void>;
};

export function computeDelta(previous: bigint | null, current: bigint): bigint {
  if (previous === null) {
    return 0n;
  }
  return current - previous;
}

export function makeRecord(
  address: string,
  balance: bigint,
  delta: bigint,
  block: number,
  now: Date,
): BalanceRecord {
  return {
    ts: now.toISOString(),
    address,
    balance: formatWei(balance),
    delta: formatWei(delta),
    block,
  };
}

export async function pollOnce(
  options: WatchOptions,
  previous: bigint | null,
  deps: WatchDeps,
): Promise<{ record: BalanceRecord; balance: bigint }> {
  const rpc = { url: options.rpcUrl };
  const [balance, block] = await Promise.all([
    deps.getBalance(rpc, options.address),
    deps.getBlockNumber(rpc),
  ]);
  const delta = computeDelta(previous, balance);
  return {
    record: makeRecord(options.address, balance, delta, block, options.now()),
    balance,
  };
}

const defaultDeps: WatchDeps = {
  getBalance,
  getBlockNumber,
  sleep: (ms: number) => new Promise((resolve) => setTimeout(resolve, ms)),
};

export async function watch(options: WatchOptions, deps: WatchDeps = defaultDeps): Promise<void> {
  let previous: bigint | null = null;
  let running = true;
  const stop = () => {
    running = false;
  };
  process.once('SIGINT', stop);
  try {
    do {
      const result = await pollOnce(options, previous, deps);
      options.stdout(encodeRecord(result.record));
      previous = result.balance;
      if (options.once) {
        break;
      }
      await deps.sleep(options.intervalMs);
    } while (running);
  } finally {
    process.removeListener('SIGINT', stop);
  }
}
