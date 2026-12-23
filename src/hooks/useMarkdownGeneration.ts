import { useCallback, useEffect, useRef, useState } from 'react';
import strings from '../constant/en-us.json';
import { combineBriefs, type VisualBrief } from '../services/config/combineBriefs';
import { prepareConfigs, ConfigInputError } from '../services/config/prepareConfig';
import { generateMarkdown, LlmRequestError } from '../services/llm/llmService';
import type { llmProviderSettings } from '../types/llm.types';

export function useMarkdownGeneration(settings: llmProviderSettings) {
  const controller = useRef<AbortController | null>(null);
  const [markdown, setMarkdown] = useState('');
  const [error, setError] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });

  useEffect(() => () => controller.current?.abort(), []);

  const cancel = useCallback(() => {
    controller.current?.abort();
    controller.current = null;
    setIsGenerating(false);
  }, []);

  const generate = useCallback(async (source: string) => {
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;
    setMarkdown('');
    setError('');
    setIsGenerating(true);
    setProgress({ current: 0, total: 0 });

    const briefs: VisualBrief[] = [];
    try {
      const configs = prepareConfigs(source);
      // Each visual is a separate stateless request so one large config never shares a context window.
      for (const [index, { json, page, pageNumber }] of configs.entries()) {
        setProgress({ current: index + 1, total: configs.length });
        briefs.push({ markdown: await generateMarkdown(settings, json, current.signal), page, pageNumber });
        if (controller.current !== current) return;
      }
      setMarkdown(combineBriefs(briefs));
    } catch (caught) {
      if (controller.current !== current) return;
      setMarkdown(combineBriefs(briefs));
      if (caught instanceof ConfigInputError || caught instanceof LlmRequestError) {
        setError(caught.message);
      } else {
        console.error(strings.llmUnexpected, caught);
        setError(strings.llmUnexpected);
      }
    } finally {
      if (controller.current === current) {
        controller.current = null;
        setIsGenerating(false);
      }
    }
  }, [settings]);

  const reset = useCallback(() => {
    cancel();
    setMarkdown('');
    setError('');
    setProgress({ current: 0, total: 0 });
  }, [cancel]);

  return { markdown, error, isGenerating, progress, generate, cancel, reset };
}
