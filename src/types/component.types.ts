import type { ReactNode, Ref } from 'react';
import type { AppSettings, ColorScheme } from '../utils/storage';
import type { ProviderSettings } from './provider.types';
import type { ImportedFile } from './visual.types';

export interface AppLayoutProps {
  headerActions: ReactNode;
  children: ReactNode;
}

export interface WorkspacePanelProps {
  ref?: Ref<HTMLElement>;
  headingId: string;
  title: string;
  icon: ReactNode;
  children: ReactNode;
}

export interface ConfigConverterProps {
  colorScheme: ColorScheme;
  providerSettings: ProviderSettings;
}

export interface ConfigJsonEditorProps {
  colorScheme: ColorScheme;
  isGenerating: boolean;
  onConvert: (source: string) => void;
  onCancel: () => void;
  onReset: () => void;
}

export interface ChooseVisualsDialogProps {
  file: ImportedFile;
  onCancel: () => void;
  onConfirm: (selectedIndexes: number[]) => void;
}

export interface ConfigMarkdownPreviewProps {
  markdown: string;
  isGenerating: boolean;
  progress: { current: number; total: number };
  error: string;
}

export type MarkdownViewMode = 'preview' | 'source';

export interface MarkdownViewProps {
  markdown: string;
}

export interface OnboardingTourProps {
  open: boolean;
  onClose: () => void;
}

export interface SettingsDialogProps {
  settings: AppSettings;
  storageError: string;
  onSave: (settings: AppSettings) => boolean;
}
