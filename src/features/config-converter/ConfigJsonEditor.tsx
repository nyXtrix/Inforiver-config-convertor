import { Button, Spinner, Text, tokens } from '@fluentui/react-components';
import { AppMessageBar } from '../../components/shared/AppMessageBar';
import { CodeRegular, DismissRegular, PlayRegular } from '@fluentui/react-icons';
import { json } from '@codemirror/lang-json';
import { foldGutter, forceParsing } from '@codemirror/language';
import CodeMirror, { EditorView, Prec, highlightActiveLineGutter, lineNumbers } from '@uiw/react-codemirror';
import { applyEdits, format, parse, type ParseError } from 'jsonc-parser';
import { useEffect, useMemo, useRef, useState } from 'react';
import { WorkspacePanel } from '../../components/shared/WorkspacePanel';
import strings from '../../constant/en-us.json';
import { PbixInputError, extractPbixVisuals } from '../../services/pbix/extractPbixVisuals';
import { useConfigJsonEditorStyles } from '../../styles/ConfigJsonEditor.styles';
import { useWorkspacePanelStyles } from '../../styles/WorkspacePanel.styles';
import type { ConfigJsonEditorProps } from '../../types/utils.types';

function formatJson(value: string) {
  const errors: ParseError[] = [];
  parse(value, errors, { disallowComments: true, allowTrailingComma: false });
  if (errors.length) return undefined;

  return applyEdits(value, format(value, undefined, { insertSpaces: true, tabSize: 2 }));
}

const editorTheme = Prec.highest(EditorView.theme({
  '&': { height: '100%', fontSize: tokens.fontSizeBase300, backgroundColor: tokens.colorNeutralBackground1 },
  '.cm-scroller': { fontFamily: tokens.fontFamilyMonospace, lineHeight: tokens.lineHeightBase400 },
  '.cm-content': { paddingBlock: tokens.spacingVerticalS },
  '.cm-line': { paddingInline: tokens.spacingHorizontalM },
  '.cm-gutters': {
    backgroundColor: tokens.colorNeutralBackground2,
    color: tokens.colorNeutralForeground3,
    borderRight: `1px solid ${tokens.colorNeutralStroke2}`,
  },
  '&.cm-focused': { outline: 'none' },
}));

function foldMarker(open: boolean) {
  const marker = document.createElement('span');
  marker.className = open ? 'cm-foldMarker' : 'cm-foldMarker cm-foldMarker-closed';
  marker.title = open ? strings.collapse : strings.expand;
  marker.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  return marker;
}

// Fold gutter first so the expand/collapse chevrons sit left of the line numbers.
const gutters = [foldGutter({ markerDOM: foldMarker }), lineNumbers(), highlightActiveLineGutter()];

// CodeMirror parses lazily up to the viewport, so outer objects in large configs
// have no fold marker until their closing brace is parsed. Parse the whole doc instead.
const fullParse = EditorView.updateListener.of((update) => {
  if (!update.docChanged) return;
  const { view } = update;
  setTimeout(() => forceParsing(view, view.state.doc.length, 1000));
});

export function ConfigJsonEditor({
  colorScheme, isGenerating, onConvert, onCancel, onReset,
}: ConfigJsonEditorProps) {
  const pane = useWorkspacePanelStyles();
  const styles = useConfigJsonEditorStyles();
  const picker = useRef<HTMLInputElement>(null);
  const revision = useRef(0);
  const editorView = useRef<EditorView | null>(null);
  const focusEditorAfterClear = useRef(false);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [isReadingFile, setIsReadingFile] = useState(false);

  useEffect(() => {
    if (!focusEditorAfterClear.current) return;
    focusEditorAfterClear.current = false;
    editorView.current?.focus();
  }, [text]);

  const extensions = useMemo(() => [
    json(),
    gutters,
    fullParse,
    editorTheme,
    EditorView.contentAttributes.of({ 'aria-labelledby': 'input-heading' }),
    EditorView.domEventHandlers({
      paste(event, view) {
        const pasted = event.clipboardData?.getData('text');
        if (!pasted) return false;
        const { from, to } = view.state.selection.main;
        const doc = view.state.doc.toString();
        const formatted = formatJson(doc.slice(0, from) + pasted + doc.slice(to));
        if (formatted === undefined) return false;
        event.preventDefault();
        view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: formatted }, selection: { anchor: 0 } });
        return true;
      },
    }),
  ], []);

  async function loadFile(files: FileList) {
    const request = ++revision.current;
    const file = files.item(0);
    const name = file?.name.toLowerCase() ?? '';
    const isPbix = name.endsWith('.pbix');
    if (files.length !== 1 || !file || (!isPbix && !name.endsWith('.json'))) {
      setError(strings.fileError);
      return;
    }

    setError('');
    if (isPbix) {
      setIsReadingFile(true);
      try {
        const visuals = await extractPbixVisuals(file);
        if (request !== revision.current) return;
        setText(JSON.stringify(visuals.length === 1 ? visuals[0] : visuals, null, 2));
      } catch (pbixError) {
        if (request !== revision.current) return;
        if (!(pbixError instanceof PbixInputError)) console.error(strings.pbixInvalid, pbixError);
        setError(pbixError instanceof PbixInputError ? pbixError.message : strings.pbixInvalid);
      } finally {
        if (request === revision.current) setIsReadingFile(false);
      }
      return;
    }

    try {
      const contents = await file.text();
      if (request === revision.current) setText(formatJson(contents) ?? contents);
    } catch {
      if (request === revision.current) setError(strings.fileReadError);
    }
  }

  return (
    <WorkspacePanel
      headingId="input-heading"
      title={strings.configInput}
      icon={<CodeRegular fontSize={20} />}
      headerActions={(
        <div className={styles.headerActions}>
          <input ref={picker} type="file" accept=".json,application/json,.pbix" hidden onChange={(event) => {
            if (event.currentTarget.files?.length) void loadFile(event.currentTarget.files);
            event.currentTarget.value = '';
          }} />
          <Button size="small" disabled={isReadingFile} onClick={() => picker.current?.click()}>{strings.browse}</Button>
          <Button
            size="small"
            appearance="subtle"
            icon={<DismissRegular />}
            aria-label={strings.clearInput}
            title={strings.clearInput}
            disabled={!text}
            onClick={() => {
              revision.current++;
              focusEditorAfterClear.current = true;
              setText('');
              setError('');
              setIsReadingFile(false);
            }}
          />
        </div>
      )}
    >
      <div className={pane.frame}>
        <div className={pane.toolbar} onDragOver={(event) => {
          if (event.dataTransfer.types.includes('Files')) {
            event.preventDefault();
            event.dataTransfer.dropEffect = 'copy';
          }
        }} onDrop={(event) => {
          event.preventDefault();
          if (event.dataTransfer.files.length) void loadFile(event.dataTransfer.files);
        }}>
          {isReadingFile ? (
            <Spinner size="extra-tiny" label={strings.pbixReading} />
          ) : (
            <Text size={200} className={pane.toolbarText}>{strings.dropFile}</Text>
          )}
        </div>
        <div className={pane.viewport}>
          <CodeMirror
            className={styles.editor}
            height="100%"
            theme={colorScheme}
            onCreateEditor={(view) => { editorView.current = view; }}
            value={text}
            placeholder={strings.configInputHint}
            extensions={extensions}
            basicSetup={{
              autocompletion: false,
              highlightActiveLine: false,
              foldGutter: false,
              lineNumbers: false,
              highlightActiveLineGutter: false,
            }}
            onChange={(value) => {
              revision.current++;
              setText(value);
              setError('');
            }}
          />
        </div>
        {error && <AppMessageBar intent="error">{error}</AppMessageBar>}
      </div>
      <div className={pane.actions}>
        <Button
          appearance="primary"
          icon={isGenerating ? <Spinner size="tiny" /> : <PlayRegular />}
          disabled={!text.trim() || isGenerating || isReadingFile}
          onClick={() => onConvert(text)}
        >
          {isGenerating ? strings.converting : strings.convert}
        </Button>
        {isGenerating && <Button onClick={onCancel}>{strings.cancel}</Button>}
        <Button appearance="subtle" onClick={onReset}>{strings.reset}</Button>
      </div>
    </WorkspacePanel>
  );
}
