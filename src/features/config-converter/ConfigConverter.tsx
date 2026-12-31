import { useState } from 'react';
import { useMarkdownGeneration } from '@/hooks/useMarkdownGeneration';
import type { ConfigConverterProps } from '@/types/component.types';
import { ConfigJsonEditor } from './components/ConfigJsonEditor';
import { ConfigMarkdownPreview } from './components/ConfigMarkdownPreview';

export function ConfigConverter({ colorScheme, providerSettings }: ConfigConverterProps) {
  const [editorId, setEditorId] = useState(0);
  const { markdown, isGenerating, progress, error, generate, cancel, reset } = useMarkdownGeneration(providerSettings);

  function resetAll() {
    reset();
    // New key resets the editor
    setEditorId((id) => id + 1);
  }

  return (
    <div className="grid grid-cols-1 gap-4 min-[900px]:h-[clamp(440px,calc(100dvh-144px),900px)] min-[900px]:grid-cols-2">
      <ConfigJsonEditor
        key={editorId}
        colorScheme={colorScheme}
        isGenerating={isGenerating}
        onConvert={(jsonText) => { void generate(jsonText); }}
        onCancel={cancel}
        onReset={resetAll}
      />
      <ConfigMarkdownPreview markdown={markdown} isGenerating={isGenerating} progress={progress} error={error} />
    </div>
  );
}
