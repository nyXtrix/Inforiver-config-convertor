import type { ReactElement, ReactNode } from 'react';
import type { llmProviderSettings } from './llm.types';

export type ThemePreference = 'system' | 'light' | 'dark';

export interface AppSettings {
  llm: llmProviderSettings;
  rememberKey: boolean;
  theme: ThemePreference;
}

export interface AppLayoutProps {
  headerActions: ReactNode;
  children: ReactNode;
}

export interface WorkspacePanelProps {
  headingId: string;
  title: string;
  icon: ReactNode;
  headerActions?: ReactNode;
  children: ReactNode;
}

export interface ConfigConverterProps {
  colorScheme: 'light' | 'dark';
  llmSettings: llmProviderSettings;
}

export interface ConfigJsonEditorProps {
  colorScheme: 'light' | 'dark';
  isGenerating: boolean;
  onConvert: (source: string) => void;
  onCancel: () => void;
  onReset: () => void;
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
  trigger: ReactElement;
  settings: AppSettings;
  storageError: string;
  onSave: (settings: AppSettings) => boolean;
}
