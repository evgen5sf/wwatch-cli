# wwatch-cli

Poll a stub JSON-RPC endpoint for one address and print balance deltas as JSONL. No daemon, no database: one process, one address, one line per sample.

## Quick start

```sh
node --experimental-strip-types src/cli.ts 0xabc --rpc http://localhost:8545 --interval 2000
```

If the package is linked, the same command is:

```sh
wwatch 0xabc --rpc http://localhost:8545
```

Stop with Ctrl-C. Use `--once` for a single sample.

## Flags

| Flag | Default | Meaning |
| --- | --- | --- |
| `--rpc <url>` | `http://localhost:8545` | JSON-RPC endpoint. |
| `--interval <ms>` | `5000` | Delay between polls; minimum `250`. |
| `--once` | off | Poll once and exit. |
| `-h`, `--help` | off | Print usage. |

Positional argument: address matching `^0x[0-9a-fA-F]{1,64}$`.

## Output

Every sample is one JSON object followed by a newline. The first sample has `delta` set to `0`. Later samples subtract the previous balance.

```json
{"ts":"2025-01-01T00:00:00.000Z","address":"0xabc","balance":"1000","delta":"0","block":1}
{"ts":"2025-01-01T00:00:05.000Z","address":"0xabc","balance":"1250","delta":"250","block":2}
```

Fields:

- `ts`: ISO timestamp from the local clock.
- `address`: normalized input address.
- `balance`: current balance as a decimal string.
- `delta`: signed change from the previous sample, as a decimal string.
- `block`: latest block number reported by the RPC stub.

## Behavior

- Polls `eth_getBalance` and `eth_blockNumber` with built-in `fetch`.
- Aborts an RPC request after `5000` ms.
- Writes errors to stderr and exits with code `3` on RPC failure.
- Exits with code `2` on usage errors.

## Tests

```sh
npm test
```

The suite uses `node:test` and does not require network access.
