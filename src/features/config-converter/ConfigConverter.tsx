import { useState } from 'react';
import { useMarkdownGeneration } from '../../hooks/useMarkdownGeneration';
import { useConfigConverterStyles } from '../../styles/ConfigConverter.styles';
import type { ConfigConverterProps } from '../../types/utils.types';
import { ConfigJsonEditor } from './ConfigJsonEditor';
import { ConfigMarkdownPreview } from './ConfigMarkdownPreview';

export function ConfigConverter({ colorScheme, llmSettings }: ConfigConverterProps) {
  const styles = useConfigConverterStyles();
  const [inputVersion, setInputVersion] = useState(0);
  const generation = useMarkdownGeneration(llmSettings);

  function reset() {
    generation.reset();
    setInputVersion((version) => version + 1);
  }

  return (
    <div className={styles.panes}>
      <ConfigJsonEditor
        key={inputVersion}
        colorScheme={colorScheme}
        isGenerating={generation.isGenerating}
        onConvert={(source) => { void generation.generate(source); }}
        onCancel={generation.cancel}
        onReset={reset}
      />
      <ConfigMarkdownPreview
        markdown={generation.markdown}
        isGenerating={generation.isGenerating}
        progress={generation.progress}
        error={generation.error}
      />
    </div>
  );
}
