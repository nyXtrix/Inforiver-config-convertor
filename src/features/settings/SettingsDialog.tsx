import { SettingsIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogTitle, DialogTrigger } from '@/components/ui/Dialog';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { MessageBar } from '@/components/ui/MessageBar';
import { Select } from '@/components/ui/Select';
import { Spinner } from '@/components/ui/Spinner';
import { Switch } from '@/components/ui/Switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import { Tooltip } from '@/components/ui/Tooltip';
import strings from '@/constant/en-us.json';
import { defaultProviderSettings, providers, urlFields } from '@/constant/providers';
import { ModelRequestError, testConnection } from '@/services/llmService';
import type { SettingsDialogProps } from '@/types/component.types';
import type { CustomProtocol, ProviderField, ProviderId, UrlError } from '@/types/provider.types';
import { getMissingFields, getProvider, getUrlError } from '@/utils/providerSettings';
import type { AppSettings, ThemePreference } from '@/utils/storage';

const themes: ThemePreference[] = ['system', 'light', 'dark'];
const themeOptions = themes.map((value) => ({ value, label: strings[value] }));
const providerOptions = providers.map(({ id, label }) => ({ value: id, label }));
const protocolOptions: readonly { value: CustomProtocol; label: string }[] = [
  { value: 'openai-compatible', label: strings.openAiCompatible },
  { value: 'anthropic', label: strings.anthropicMessages },
];

const fieldLabels: Record<ProviderField, string> = {
  endpoint: strings.endpoint,
  deployment: strings.deployment,
  apiVersion: strings.apiVersion,
  baseUrl: strings.baseUrl,
  customProtocol: strings.customProtocol,
  model: strings.model,
  apiKey: strings.apiKey,
};

const fieldPlaceholders: Partial<Record<ProviderField, string>> = {
  endpoint: strings.endpointPlaceholder,
  baseUrl: strings.baseUrlPlaceholder,
};

const urlErrorMessages: Record<UrlError, string> = {
  invalidUrl: strings.invalidUrl,
  httpsRequired: strings.httpsRequired,
};

const anthropicBaseUrl = 'https://api.anthropic.com/v1';

function getBaseUrl(protocol: CustomProtocol, currentUrl: string) {
  if (protocol === 'anthropic') return currentUrl || anthropicBaseUrl;
  return currentUrl === anthropicBaseUrl ? '' : currentUrl;
}

function getInputType(field: ProviderField) {
  if (field === 'apiKey') return 'password';
  return urlFields.has(field) ? 'url' : 'text';
}

interface TestStatus {
  type: 'info' | 'success' | 'error';
  message: string;
}

export function SettingsDialog({ settings, storageError, onSave }: SettingsDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState<AppSettings>(settings);
  const [testStatus, setTestStatus] = useState<TestStatus>();
  const currentTest = useRef<AbortController | null>(null);

  const provider = getProvider(draft.llm.provider);
  const usesDefaultModel = provider.id === 'default';
  const isTesting = testStatus?.type === 'info';
  const getFieldError = (field: ProviderField) =>
    urlFields.has(field) && draft.llm[field].trim() ? getUrlError(draft.llm[field]) : undefined;
  const hasUrlError = provider.fields.some((field) => getFieldError(field));
  const hasMissingFields = getMissingFields(draft.llm).length > 0;

  function stopTest() {
    currentTest.current?.abort();
    currentTest.current = null;
    setTestStatus(undefined);
  }

  useEffect(() => () => currentTest.current?.abort(), []);

  function updateField(field: Exclude<ProviderField, 'customProtocol'>, value: string) {
    stopTest();
    setDraft((current) => ({ ...current, llm: { ...current.llm, [field]: value } }));
  }

  function updateCustomProtocol(value: CustomProtocol) {
    stopTest();
    setDraft((current) => ({
      ...current,
      llm: {
        ...current.llm,
        customProtocol: value,
        baseUrl: getBaseUrl(value, current.llm.baseUrl),
      },
    }));
  }

  function changeProvider(provider: ProviderId) {
    stopTest();
    setDraft((current) => ({
      ...current,
      llm: { ...defaultProviderSettings, provider },
      rememberKey: provider !== 'default' && current.rememberKey,
    }));
  }

  async function runTest() {
    stopTest();
    const thisTest = new AbortController();
    currentTest.current = thisTest;
    setTestStatus({ type: 'info', message: strings.testingConnection });

    try {
      await testConnection(draft.llm, thisTest.signal);
      if (currentTest.current === thisTest) {
        setTestStatus({ type: 'success', message: strings.connectionSucceeded });
      }
    } catch (error) {
      if (currentTest.current !== thisTest) return;
      setTestStatus({
        type: 'error',
        message: error instanceof ModelRequestError ? error.message : strings.llmUnexpected,
      });
    } finally {
      if (currentTest.current === thisTest) currentTest.current = null;
    }
  }

  function handleOpenChange(shouldOpen: boolean) {
    if (shouldOpen) setDraft(settings);
    else stopTest();
    setIsOpen(shouldOpen);
  }

  function save() {
    if (hasUrlError) return;
    stopTest();
    if (onSave(draft)) setIsOpen(false);
  }

  function renderProviderField(field: ProviderField) {
    const inputId = `provider-${field}`;
    const urlError = getFieldError(field);
    const isAccessToken = field === 'apiKey' && provider.id === 'hugging-face';
    const usesAnthropicUrl = field === 'baseUrl' && draft.llm.customProtocol === 'anthropic';
    const hint = field === 'baseUrl' ? strings.baseUrlHint : undefined;

    return (
      <Field
        key={`${provider.id}-${field}`}
        inputId={inputId}
        label={isAccessToken ? strings.accessToken : fieldLabels[field]}
        hint={hint}
        error={urlError && urlErrorMessages[urlError]}
        isRequired={!provider.optionalFields?.includes(field)}
      >
        {field === 'customProtocol' ? (
          <Select id={inputId} value={draft.llm.customProtocol} options={protocolOptions} onChange={updateCustomProtocol} />
        ) : (
          <Input
            id={inputId}
            type={getInputType(field)}
            autoComplete="off"
            placeholder={usesAnthropicUrl ? anthropicBaseUrl : fieldPlaceholders[field]}
            aria-invalid={urlError !== undefined}
            aria-describedby={urlError ? `${inputId}-error` : hint && `${inputId}-hint`}
            value={draft.llm[field]}
            onChange={(event) => updateField(field, event.target.value)}
          />
        )}
      </Field>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <Tooltip text={strings.settings}>
        <DialogTrigger asChild>
          <Button variant="ghost" size="icon" aria-label={strings.settings}><SettingsIcon /></Button>
        </DialogTrigger>
      </Tooltip>
      <DialogContent>
        <DialogTitle>{strings.settings}</DialogTitle>
        <Tabs defaultValue="provider">
          <TabsList aria-label={strings.settings}>
            <TabsTrigger value="provider">{strings.providerTab}</TabsTrigger>
            <TabsTrigger value="general">{strings.generalTab}</TabsTrigger>
          </TabsList>

          <TabsContent value="provider" className="grid gap-3 pt-5 pb-2">
            <Field inputId="provider" label={strings.provider}>
              <Select id="provider" value={draft.llm.provider} options={providerOptions} onChange={changeProvider} />
            </Field>
            {provider.fields.map(renderProviderField)}

            {!usesDefaultModel && (
              <div className="grid gap-1">
                <Switch
                  checked={draft.rememberKey}
                  onChange={(rememberKey) => setDraft((current) => ({ ...current, rememberKey }))}
                >
                  {strings.remember}
                </Switch>
                <p className="text-xs text-muted-foreground">{strings.rememberHelp}</p>
              </div>
            )}

            <div className="grid justify-items-start gap-1">
              <Button disabled={isTesting || hasUrlError || hasMissingFields} onClick={() => { void runTest(); }}>
                {isTesting && <Spinner />}
                {strings.testConnection}
              </Button>
              <p className="text-xs text-muted-foreground">{strings.testConnectionHint}</p>
            </div>
            {testStatus && <MessageBar type={testStatus.type}>{testStatus.message}</MessageBar>}
            {storageError && <MessageBar type="error">{storageError}</MessageBar>}
          </TabsContent>

          <TabsContent value="general" className="pt-5 pb-2">
            <Field inputId="theme" label={strings.theme}>
              <Select
                id="theme"
                value={draft.theme}
                options={themeOptions}
                onChange={(theme) => setDraft((current) => ({ ...current, theme }))}
              />
            </Field>
          </TabsContent>
        </Tabs>
        <DialogFooter>
          <DialogClose asChild><Button>{strings.cancel}</Button></DialogClose>
          <Button variant="primary" disabled={hasUrlError} onClick={save}>{strings.save}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
