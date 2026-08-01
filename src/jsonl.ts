export type BalanceRecord = {
  ts: string;
  address: string;
  balance: string;
  delta: string;
  block: number;
};

export function encodeRecord(record: BalanceRecord): string {
  return JSON.stringify(record) + '\n';
}

export function parseRecord(line: string): BalanceRecord | null {
  try {
    const value = JSON.parse(line) as Partial<BalanceRecord>;
    if (
      typeof value.ts !== 'string' ||
      typeof value.address !== 'string' ||
      typeof value.balance !== 'string' ||
      typeof value.delta !== 'string' ||
      typeof value.block !== 'number'
    ) {
      return null;
    }
    return value as BalanceRecord;
  } catch {
    return null;
  }
}

export function splitLines(buffer: string): { lines: string[]; rest: string } {
  const parts = buffer.split('\n');
  const rest = parts.pop() ?? '';
  return { lines: parts.filter((line) => line.length > 0), rest };
}
