export interface PbixField {
  unifiedName: string;
  label: string;
  kind: string;
}

export interface PbixVisual {
  config: Record<string, unknown>;
  meta: Record<string, unknown>;
}
