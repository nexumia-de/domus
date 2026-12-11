export function applyValues<T extends { id: string }>(
  ingredients: readonly T[],
  values: readonly {
    id: string;
    property: string;
    value: number;
    evidence: { status: string; source: object };
  }[],
): T[];
