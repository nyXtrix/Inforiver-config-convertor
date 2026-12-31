import { useCallback, useEffect, useRef, useState } from 'react';
import strings from '../constant/en-us.json';
import { generateMarkdown, ModelRequestError } from '../services/llmService';
import type { ProviderSettings } from '../types/provider.types';
import type { VisualBrief } from '../types/visual.types';
import { combineBriefs, ConfigInputError, prepareConfig } from '../utils/config';

const noProgress = { current: 0, total: 0 };

function getErrorMessage(error: unknown) {
  if (error instanceof ConfigInputError || error instanceof ModelRequestError) return error.message;
  console.error(strings.llmUnexpected, error);
  return strings.llmUnexpected;
}

function getSkippedMessage(skippedCount: number, briefCount: number) {
  if (!skippedCount) return '';
  if (!briefCount) return strings.configUnsupportedVisual;
  return strings.configUnsupportedVisualsSkipped.replace('{count}', String(skippedCount));
}

export function useMarkdownGeneration(providerSettings: ProviderSettings) {
  const currentRun = useRef<AbortController | null>(null);
  const [markdown, setMarkdown] = useState('');
  const [error, setError] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(noProgress);

  useEffect(() => () => currentRun.current?.abort(), []);

  const cancel = useCallback(() => {
    currentRun.current?.abort();
    currentRun.current = null;
    setIsGenerating(false);
  }, []);

  const generate = useCallback(async (jsonText: string) => {
    currentRun.current?.abort();
    const thisRun = new AbortController();
    currentRun.current = thisRun;
    // True after Cancel or a newer run
    const isReplaced = () => currentRun.current !== thisRun;

    setMarkdown('');
    setError('');
    setIsGenerating(true);
    setProgress(noProgress);

    const briefs: VisualBrief[] = [];
    let skippedCount = 0;
    try {
      const visuals = prepareConfig(jsonText);
      for (const [index, { outline, page, pageNumber }] of visuals.entries()) {
        setProgress({ current: index + 1, total: visuals.length });
        const brief = await generateMarkdown(providerSettings, outline, thisRun.signal);
        if (isReplaced()) return;
        if (brief === undefined) skippedCount++;
        else briefs.push({ markdown: brief, page, pageNumber });
      }
      setMarkdown(combineBriefs(briefs));
      setError(getSkippedMessage(skippedCount, briefs.length));
    } catch (runError) {
      if (isReplaced()) return;
      setMarkdown(combineBriefs(briefs));
      setError(getErrorMessage(runError));
    } finally {
      if (!isReplaced()) {
        currentRun.current = null;
        setIsGenerating(false);
      }
    }
  }, [providerSettings]);

  const reset = useCallback(() => {
    cancel();
    setMarkdown('');
    setError('');
    setProgress(noProgress);
  }, [cancel]);

  return { markdown, error, isGenerating, progress, generate, cancel, reset };
}
