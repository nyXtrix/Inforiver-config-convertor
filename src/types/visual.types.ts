import type { JsonObject } from '../utils/json';

export interface VisualSummary {
  typeName: string;
  title?: string;
  fields: string;
  page?: string;
  isSupported: boolean;
  addedItemCount: number;
}

export interface ImportedFile {
  id: number;
  name: string;
  visuals: JsonObject[];
  selectedIndexes?: number[];
  isEdited?: boolean;
}

export interface PreparedVisual {
  outline: string;
  page?: string;
  pageNumber?: number;
}

export interface VisualBrief {
  markdown: string;
  page?: string;
  pageNumber?: number;
}
