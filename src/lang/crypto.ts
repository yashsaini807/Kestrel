export function matrixAdd(m1: unknown, m2: unknown): number[][] {
  const a = Array.isArray(m1) ? m1.map((row) => (Array.isArray(row) ? row.map(Number) : [])) : [];
  const b = Array.isArray(m2) ? m2.map((row) => (Array.isArray(row) ? row.map(Number) : [])) : [];
  if (a.length !== b.length || a[0]?.length !== b[0]?.length) throw new Error('matrix_add() requires matrices of identical dimensions.');
  return a.map((row, i) => row.map((val, j) => val + b[i][j]));
}

export function treeMap(node: unknown, childrenKey?: unknown): unknown {
  const key = String(childrenKey ?? 'children');
  const walk = (n: unknown): unknown => {
    if (!n || typeof n !== 'object') return n;
    const clone = { ...(n as Record<string, unknown>) };
    const children = clone[key];
    if (Array.isArray(children)) {
      clone[key] = children.map((c) => walk(c));
    }
    return clone;
  };
  return walk(node);
}
