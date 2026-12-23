import {
  Button, Dialog, DialogActions, DialogBody, DialogContent, DialogSurface, DialogTitle, DialogTrigger,
  Field, Input, mergeClasses, Spinner, Switch, Tab, TabList,
} from '@fluentui/react-components';
import { AppMessageBar } from '../../components/shared/AppMessageBar';
import { useEffect, useRef, useState } from 'react';
import { AppDropdown } from '../../components/shared/AppDropdown';
import strings from '../../constant/en-us.json';
import {
  defaultLlmSettings, getLlmProvider, getMissingFields,
  llmProviders, urlFields, validateServiceUrl,
} from '../../services/llm/providerRegistry';
import { LlmRequestError, testConnection } from '../../services/llm/llmService';
import { useSettingsDialogStyles } from '../../styles/SettingsDialog.styles';
import type { llmCustomProtocol, llmSettingField, ServiceUrlError } from '../../types/llm.types';
import type { AppSettings, SettingsDialogProps, ThemePreference } from '../../types/utils.types';

const themes: ThemePreference[] = ['system', 'light', 'dark'];
const themeOptions = themes.map((value) => ({ value, label: strings[value] }));
const providerOptions = llmProviders.map(({ id, label }) => ({ value: id, label }));
const protocolOptions: readonly { value: llmCustomProtocol; label: string }[] = [
  { value: 'openai-compatible', label: strings.openAiCompatible },
  { value: 'anthropic', label: strings.anthropicMessages },
];

const fieldLabels: Record<llmSettingField, string> = {
  endpoint: strings.endpoint,
  deployment: strings.deployment,
  apiVersion: strings.apiVersion,
  baseUrl: strings.baseUrl,
  customProtocol: strings.customProtocol,
  model: strings.model,
  apiKey: strings.apiKey,
};

const fieldPlaceholders: Partial<Record<llmSettingField, string>> = {
  endpoint: strings.endpointPlaceholder,
  baseUrl: strings.baseUrlPlaceholder,
};

const urlErrorMessages: Record<ServiceUrlError, string> = {
  invalidUrl: strings.invalidUrl,
  httpsRequired: strings.httpsRequired,
};

interface TestStatus {
  intent: 'info' | 'success' | 'error';
  message: string;
}

export function SettingsDialog({ trigger, settings, storageError, onSave }: SettingsDialogProps) {
  const styles = useSettingsDialogStyles();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'provider' | 'general'>('provider');
  const [draft, setDraft] = useState<AppSettings>(settings);
  const [testStatus, setTestStatus] = useState<TestStatus>();
  const testController = useRef<AbortController | null>(null);

  const provider = getLlmProvider(draft.llm.provider);
  const usesDefaultModel = provider.id === 'default';
  const isTesting = testStatus?.intent === 'info';
  const getUrlError = (field: llmSettingField) =>
    urlFields.has(field) && draft.llm[field].trim() ? validateServiceUrl(draft.llm[field]) : undefined;
  const hasUrlError = provider.fields.some((field) => getUrlError(field));
  const hasMissingFields = getMissingFields(draft.llm).length > 0;

  function stopTest() {
    testController.current?.abort();
    testController.current = null;
    setTestStatus(undefined);
  }

  useEffect(() => () => testController.current?.abort(), []);

  function updateField(field: Exclude<llmSettingField, 'customProtocol'>, value: string) {
    stopTest();
    setDraft((current) => ({ ...current, llm: { ...current.llm, [field]: value } }));
  }

  function updateCustomProtocol(value: llmCustomProtocol) {
    stopTest();
    setDraft((current) => ({
      ...current,
      llm: {
        ...current.llm,
        customProtocol: value,
        baseUrl: value === 'anthropic'
          ? current.llm.baseUrl || 'https://api.anthropic.com/v1'
          : current.llm.baseUrl === 'https://api.anthropic.com/v1' ? '' : current.llm.baseUrl,
      },
    }));
  }

  async function runTest() {
    stopTest();
    const controller = new AbortController();
    testController.current = controller;
    setTestStatus({ intent: 'info', message: strings.testingConnection });

    try {
      await testConnection(draft.llm, controller.signal);
      if (testController.current === controller) {
        setTestStatus({ intent: 'success', message: strings.connectionSucceeded });
      }
    } catch (error) {
      if (testController.current !== controller) return;
      setTestStatus({
        intent: 'error',
        message: error instanceof LlmRequestError ? error.message : strings.llmUnexpected,
      });
    } finally {
      if (testController.current === controller) testController.current = null;
    }
  }

  function save() {
    if (hasUrlError) return;
    stopTest();
    if (onSave(draft)) setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={(_, data) => {
      if (data.open) {
        setTab('provider');
        setDraft(settings);
      } else {
        stopTest();
      }
      setOpen(data.open);
    }}>
      <DialogTrigger disableButtonEnhancement>{trigger}</DialogTrigger>
      <DialogSurface>
        <DialogBody>
          <DialogTitle>{strings.settings}</DialogTitle>
          <DialogContent className={styles.content}>
            <TabList className={styles.tabs} aria-label={strings.settings} selectedValue={tab} onTabSelect={(_, data) => {
              if (data.value === 'provider' || data.value === 'general') setTab(data.value);
            }}>
              <Tab id="provider-tab" value="provider" aria-controls="provider-panel">{strings.providerTab}</Tab>
              <Tab id="general-tab" value="general" aria-controls="general-panel">{strings.generalTab}</Tab>
            </TabList>

            <div
              id="provider-panel"
              role="tabpanel"
              aria-labelledby="provider-tab"
              className={mergeClasses(styles.panel, tab !== 'provider' && styles.hiddenPanel)}
              hidden={tab !== 'provider'}
            >
              <Field label={strings.provider}>
                <AppDropdown
                  value={draft.llm.provider}
                  options={providerOptions}
                  onChange={(providerId) => {
                    stopTest();
                    setDraft((current) => ({
                      ...current,
                      llm: { ...defaultLlmSettings, provider: providerId },
                      rememberKey: providerId === 'default' ? false : current.rememberKey,
                    }));
                  }}
                />
              </Field>

              {provider.fields.map((field) => {
                const urlError = getUrlError(field);
                const isHuggingFace = draft.llm.provider === 'hugging-face';
                const label = field === 'apiKey' && isHuggingFace ? strings.accessToken : fieldLabels[field];
                const hint = field === 'baseUrl' ? strings.baseUrlHint : undefined;

                return (
                  <Field
                    key={`${draft.llm.provider}-${field}`}
                    label={label}
                    required={!provider.optionalFields?.includes(field)}
                    hint={hint}
                    validationState={urlError ? 'error' : 'none'}
                    validationMessage={urlError ? urlErrorMessages[urlError] : undefined}
                  >
                    {field === 'customProtocol' ? (
                      <AppDropdown value={draft.llm.customProtocol} options={protocolOptions} onChange={updateCustomProtocol} />
                    ) : (
                      <Input
                        type={field === 'apiKey' ? 'password' : urlFields.has(field) ? 'url' : 'text'}
                        autoComplete="off"
                        placeholder={
                          field === 'baseUrl' && draft.llm.customProtocol === 'anthropic'
                            ? 'https://api.anthropic.com/v1'
                            : fieldPlaceholders[field]
                        }
                        value={draft.llm[field]}
                        onChange={(_, data) => updateField(field, data.value)}
                      />
                    )}
                  </Field>
                );
              })}

              {!usesDefaultModel && <Field hint={strings.rememberHelp}>
                <Switch label={strings.remember} checked={draft.rememberKey} onChange={(_, data) => {
                  setDraft((current) => ({ ...current, rememberKey: data.checked }));
                }} />
              </Field>}

              <Field hint={strings.testConnectionHint}>
                <div>
                  <Button
                    icon={isTesting ? <Spinner size="tiny" /> : undefined}
                    disabled={isTesting || hasUrlError || hasMissingFields}
                    onClick={() => { void runTest(); }}
                  >
                    {strings.testConnection}
                  </Button>
                </div>
              </Field>
              {testStatus && <AppMessageBar intent={testStatus.intent}>{testStatus.message}</AppMessageBar>}
              {storageError && <AppMessageBar intent="error">{storageError}</AppMessageBar>}
            </div>

            <div
              id="general-panel"
              role="tabpanel"
              aria-labelledby="general-tab"
              className={mergeClasses(styles.panel, tab !== 'general' && styles.hiddenPanel)}
              hidden={tab !== 'general'}
            >
              <Field label={strings.theme}>
                <AppDropdown
                  value={draft.theme}
                  options={themeOptions}
                  onChange={(theme) => setDraft((current) => ({ ...current, theme }))}
                />
              </Field>
            </div>
          </DialogContent>
          <DialogActions>
            <DialogTrigger disableButtonEnhancement><Button>{strings.cancel}</Button></DialogTrigger>
            <Button appearance="primary" disabled={hasUrlError} onClick={save}>{strings.save}</Button>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}
