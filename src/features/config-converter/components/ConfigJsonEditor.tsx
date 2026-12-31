import { json } from '@codemirror/lang-json';
import { foldGutter, forceParsing } from '@codemirror/language';
import CodeMirror, { EditorView, highlightActiveLineGutter, lineNumbers } from '@uiw/react-codemirror';
import { cn } from 'cn';
import { CodeIcon, FileTextIcon, FolderOpenIcon, ListChecksIcon, PlayIcon, XIcon } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { flushSync } from 'react-dom';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { MessageBar } from '@/components/ui/MessageBar';
import { Spinner } from '@/components/ui/Spinner';
import { PanelContent, PanelFooter, WorkspacePanel } from '@/components/ui/WorkspacePanel';
import strings from '@/constant/en-us.json';
import type { ConfigJsonEditorProps } from '@/types/component.types';
import type { ImportedFile } from '@/types/visual.types';
import { formatJson, visualsToJson } from '@/utils/json';
import { getFileErrorMessage, isPbixFile, isSupportedFile, readVisualFile } from '@/utils/readVisualFile';
import { ChooseVisualsDialog } from './ChooseVisualsDialog';
import { jsonSearch } from './JsonSearchBar';

function createFoldMarker(isOpen: boolean) {
  const marker = document.createElement('span');
  marker.className = isOpen ? 'cm-foldMarker' : 'cm-foldMarker cm-foldMarker-closed';
  marker.title = isOpen ? strings.collapse : strings.expand;
  marker.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  return marker;
}

const gutters = [foldGutter({ markerDOM: createFoldMarker }), lineNumbers(), highlightActiveLineGutter()];

// Parse the full file to show all fold arrows
const parseWholeDocument = EditorView.updateListener.of((update) => {
  if (!update.docChanged) return;
  const { view } = update;
  setTimeout(() => forceParsing(view, view.state.doc.length, 1000));
});

const formatOnPaste = EditorView.domEventHandlers({
  paste(event, view) {
    if (view.state.readOnly) return false;
    const pastedText = event.clipboardData?.getData('text');
    if (!pastedText) return false;

    const { from, to } = view.state.selection.main;
    const currentText = view.state.doc.toString();
    const formattedText = formatJson(currentText.slice(0, from) + pastedText + currentText.slice(to));
    if (formattedText === undefined) return false;

    event.preventDefault();
    view.dispatch({
      changes: { from: 0, to: view.state.doc.length, insert: formattedText },
      selection: { anchor: 0 },
    });
    return true;
  },
});

const editorExtensions = [
  json(),
  gutters,
  parseWholeDocument,
  EditorView.contentAttributes.of({ 'aria-labelledby': 'input-heading' }),
  formatOnPaste,
  jsonSearch,
];

const editorOptions = {
  autocompletion: false,
  highlightActiveLine: false,
  foldGutter: false,
  lineNumbers: false,
  highlightActiveLineGutter: false,
};

export function ConfigJsonEditor({
  colorScheme, isGenerating, onConvert, onCancel, onReset,
}: ConfigJsonEditorProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  const editor = useRef<EditorView | null>(null);
  // Used to ignore a file that loads too late
  const changeCount = useRef(0);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [isReadingFile, setIsReadingFile] = useState(false);
  const [importedFile, setImportedFile] = useState<ImportedFile>();
  const [isChoosingVisuals, setIsChoosingVisuals] = useState(false);

  const [hasTriedToEdit, setHasTriedToEdit] = useState(false);

  const extensions = useMemo(() => {
    if (!isGenerating) return editorExtensions;
    const warn = () => setHasTriedToEdit(true);
    const editAttempts = EditorView.domEventObservers({
      beforeinput: warn,
      paste: warn,
      cut: warn,
      drop: warn,
      // These keys do not trigger beforeinput
      keydown: ({ key }) => { if (key === 'Backspace' || key === 'Delete') warn(); },
    });
    return [...editorExtensions, editAttempts];
  }, [isGenerating]);

  useEffect(() => {
    if (!isGenerating) setHasTriedToEdit(false);
  }, [isGenerating]);

  const visualCount = importedFile?.visuals.length ?? 0;
  const isWaitingForChoice = visualCount > 0 && !importedFile?.selectedIndexes;
  const isFileButtonDisabled = isReadingFile || isGenerating;

  function startNewInput() {
    changeCount.current++;
    setIsReadingFile(false);
    setError('');
  }

  async function importFile(files: File[]) {
    startNewInput();
    const changeId = changeCount.current;
    const isOutdated = () => changeId !== changeCount.current;

    const file = files.length === 1 ? files[0] : undefined;
    if (!file || !isSupportedFile(file)) {
      setError(strings.fileError);
      return;
    }

    setIsReadingFile(isPbixFile(file));
    try {
      const content = await readVisualFile(file);
      if (isOutdated()) return;
      const visuals = 'visuals' in content ? content.visuals : [];
      setImportedFile({ id: changeId, name: file.name, visuals });
      setText('text' in content ? content.text : '');
      setIsChoosingVisuals(visuals.length > 0);
    } catch (fileError) {
      if (!isOutdated()) setError(getFileErrorMessage(file, fileError));
    } finally {
      if (!isOutdated()) setIsReadingFile(false);
    }
  }

  function handleDragOver(event: DragEvent) {
    if (!event.dataTransfer.types.includes('Files')) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = isGenerating ? 'none' : 'copy';
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault();
    if (!isGenerating && event.dataTransfer.files.length) void importFile([...event.dataTransfer.files]);
  }

  function handleFileInput(event: ChangeEvent<HTMLInputElement>) {
    const { files } = event.currentTarget;
    if (files?.length) void importFile([...files]);
    // Allow the same file again
    event.currentTarget.value = '';
  }

  function showEditor(newText: string, newFile?: ImportedFile) {
    startNewInput();
    // A hidden editor cannot get focus
    flushSync(() => {
      setText(newText);
      setImportedFile(newFile);
      setIsChoosingVisuals(false);
    });
    editor.current?.focus();
  }

  function convertSelectedVisuals(selectedIndexes: number[]) {
    if (!importedFile) return;
    const selectedVisuals = selectedIndexes.map((index) => importedFile.visuals[index]);
    const selectedText = visualsToJson(selectedVisuals);
    showEditor(selectedText, { ...importedFile, selectedIndexes, isEdited: false });
    onConvert(selectedText);
  }

  function renderBarText() {
    if (isReadingFile) return <Spinner label={strings.pbixReading} />;
    if (!importedFile) return isGenerating ? strings.readOnlyWhileGenerating : strings.dropFile;
    return (
      <span className="flex gap-2">
        <span className="truncate text-foreground" title={importedFile.name}>{importedFile.name}</span>
        {isGenerating && <span className="shrink-0 @max-md:hidden">{strings.readOnly}</span>}
        {!isGenerating && importedFile.isEdited && <span className="shrink-0">{strings.edited}</span>}
      </span>
    );
  }

  return (
    <WorkspacePanel headingId="input-heading" title={strings.configInput} icon={<CodeIcon />}>
      <PanelContent>
        <div
          className="@container flex min-h-10 shrink-0 items-center gap-3 border-b bg-page px-4 py-1"
          onDragOver={handleDragOver}
          onDrop={handleDrop}
        >
          <div className="min-w-0 flex-1 text-xs text-muted-foreground">{renderBarText()}</div>
          <div className="-mr-1 flex items-center gap-1">
            <input ref={fileInput} type="file" accept=".json,application/json,.pbix" hidden onChange={handleFileInput} />
            {visualCount > 0 && !isWaitingForChoice && (
              <Button
                variant="ghost"
                size="small"
                title={strings.chooseVisuals}
                disabled={isFileButtonDisabled}
                onClick={() => setIsChoosingVisuals(true)}
              >
                <ListChecksIcon /><span className="@max-md:sr-only">{strings.chooseVisuals}</span>
              </Button>
            )}
            <Button variant="ghost" size="small" disabled={isFileButtonDisabled} onClick={() => fileInput.current?.click()}>
              <FolderOpenIcon />{strings.browse}
            </Button>
            <IconButton
              label={importedFile ? strings.removeFile : strings.clearInput}
              size="smallIcon"
              disabled={isGenerating || (!text && !importedFile)}
              onClick={() => showEditor('')}
            >
              <XIcon />
            </IconButton>
          </div>
        </div>
        {importedFile && isWaitingForChoice && (
          <div
            className="grid flex-1 content-center justify-items-center gap-2 p-3 text-center"
            onDragOver={handleDragOver}
            onDrop={handleDrop}
          >
            <FileTextIcon className="size-10 text-muted-foreground" strokeWidth={1.25} aria-hidden />
            <p className="font-semibold wrap-anywhere">{importedFile.name}</p>
            <p className="text-xs text-muted-foreground">{strings.importedFileHint.replace('{count}', String(visualCount))}</p>
            <Button className="mt-2" disabled={isFileButtonDisabled} onClick={() => setIsChoosingVisuals(true)}>
              <ListChecksIcon />{strings.chooseVisuals}
            </Button>
          </div>
        )}
        <div className={cn('min-h-0 min-w-0 flex-1', isWaitingForChoice && 'hidden')}>
          <CodeMirror
            className="json-editor"
            height="100%"
            theme={colorScheme}
            onCreateEditor={(view) => { editor.current = view; }}
            value={text}
            readOnly={isGenerating}
            placeholder={strings.configInputHint}
            extensions={extensions}
            basicSetup={editorOptions}
            onChange={(newText) => {
              startNewInput();
              setText(newText);
              if (importedFile) setImportedFile({ ...importedFile, isEdited: true });
            }}
          />
        </div>
        {isGenerating && hasTriedToEdit && <MessageBar type="warning">{strings.editWhileGenerating}</MessageBar>}
        {error && <MessageBar type="error">{error}</MessageBar>}
      </PanelContent>
      <PanelFooter>
        <Button
          variant="primary"
          disabled={!text.trim() || isGenerating || isReadingFile}
          onClick={() => onConvert(text)}
        >
          {isGenerating ? <Spinner /> : <PlayIcon />}
          {isGenerating ? strings.converting : strings.convert}
        </Button>
        {isGenerating && <Button onClick={onCancel}>{strings.cancel}</Button>}
        <Button variant="ghost" onClick={onReset}>{strings.clearAll}</Button>
      </PanelFooter>
      {importedFile && isChoosingVisuals && (
        <ChooseVisualsDialog
          key={importedFile.id}
          file={importedFile}
          onCancel={() => setIsChoosingVisuals(false)}
          onConfirm={convertSelectedVisuals}
        />
      )}
    </WorkspacePanel>
  );
}
