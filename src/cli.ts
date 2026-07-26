import { parseArgs } from 'node:util';
import { RpcError } from './rpc.ts';
import { watch } from './watch.ts';

export type CliOptions = {
  address: string;
  rpc: string;
  intervalMs: number;
  once: boolean;
  help: boolean;
};

export function usage(): string {
  return 'wwatch <address> --rpc <url> [--interval ms] [--once]';
}

export function parseCliArgs(argv: string[]): CliOptions {
  const parsed = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      rpc: { type: 'string', default: 'http://localhost:8545' },
      interval: { type: 'string', default: '5000' },
      once: { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h', default: false },
    },
  });
  const address = parsed.positionals[0] ?? '';
  if (!parsed.values.help && !address) {
    throw new Error('missing address');
  }
  if (address && !/^0x[0-9a-fA-F]{1,64}$/.test(address)) {
    throw new Error('invalid address');
  }
  const intervalMs = Number(parsed.values.interval);
  if (!Number.isFinite(intervalMs) || intervalMs < 250) {
    throw new Error('interval must be >= 250');
  }
  return {
    address,
    rpc: parsed.values.rpc,
    intervalMs,
    once: parsed.values.once,
    help: parsed.values.help,
  };
}

export async function main(argv: string[] = process.argv.slice(2)): Promise<number> {
  try {
    const options = parseCliArgs(argv);
    if (options.help) {
      console.log(usage());
      return 0;
    }
    await watch({
      address: options.address,
      rpcUrl: options.rpc,
      intervalMs: options.intervalMs,
      once: options.once,
      stdout: (chunk: string) => process.stdout.write(chunk),
      now: () => new Date(),
    });
    return 0;
  } catch (error) {
    if (error instanceof RpcError) {
      console.error(`rpc error: ${error.message}`);
      return 3;
    }
    console.error(error instanceof Error ? error.message : String(error));
    return 2;
  }
}

if (process.argv[1] && import.meta.url === `file://${process.argv[1]}`) {
  main().then((code) => {
    process.exitCode = code;
  });
}
