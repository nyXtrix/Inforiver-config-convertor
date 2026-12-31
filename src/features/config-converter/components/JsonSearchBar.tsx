import { SearchQuery, closeSearchPanel, getSearchQuery, search, setSearchQuery } from '@codemirror/search';
import { EditorView, runScopeHandlers, type EditorState } from '@uiw/react-codemirror';
import { cn } from 'cn';
import { ChevronDownIcon, ChevronUpIcon, ReplaceIcon, SearchIcon, XIcon } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { Input } from '@/components/ui/Input';
import { TooltipProvider } from '@/components/ui/Tooltip';
import strings from '@/constant/en-us.json';

const searchDelayMs = 300;

interface TextMatch {
  from: number;
  to: number;
}

function findMatches(fullText: string, searchText: string): TextMatch[] {
  if (!searchText) return [];
  // Escape special characters
  const pattern = new RegExp(searchText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'giu');
  return Array.from(fullText.matchAll(pattern), ({ index, 0: match }) => ({ from: index, to: index + match.length }));
}

interface JsonSearchBarProps {
  view: EditorView;
  state: EditorState;
}

interface SearchInputProps extends ComponentProps<typeof Input> {
  icon: ReactNode;
  label: string;
}

function SearchInput({ icon, label, ...props }: SearchInputProps) {
  return (
    <div className="relative">
      <span className="absolute top-1.5 left-2 text-muted-foreground [&_svg]:size-4" aria-hidden>{icon}</span>
      <Input
        className="h-7 pr-2 pl-8 text-xs"
        placeholder={label}
        aria-label={label}
        spellCheck={false}
        autoComplete="off"
        {...props}
      />
    </div>
  );
}

function getCountText(currentIndex: number, matchCount: number) {
  if (!matchCount) return strings.noMatches;
  if (currentIndex < 0) return strings.matchesFound.replace('{count}', String(matchCount));
  return strings.matchPosition
    .replace('{current}', String(currentIndex + 1))
    .replace('{total}', String(matchCount));
}

function JsonSearchBar({ view, state }: JsonSearchBarProps) {
  const { doc } = state;
  const { from: cursorStart, to: cursorEnd } = state.selection.main;
  const query = getSearchQuery(state);
  const [text, setText] = useState(query.search);
  const [newText, setNewText] = useState('');
  const [isReplaceOpen, setIsReplaceOpen] = useState(false);
  const lastSearch = useRef(query.search);
  const input = useRef<HTMLInputElement>(null);

  const matches = useMemo(() => findMatches(doc.toString(), query.search), [doc, query]);
  const currentIndex = matches.findIndex(({ from, to }) => from === cursorStart && to === cursorEnd);

  function select({ from, to }: TextMatch) {
    view.dispatch({
      selection: { anchor: from, head: to },
      effects: EditorView.scrollIntoView(from, { y: 'center' }),
    });
  }

  function searchNow() {
    lastSearch.current = text;
    view.dispatch({ effects: setSearchQuery.of(new SearchQuery({ search: text, literal: true })) });
    const [firstMatch] = findMatches(view.state.doc.toString(), text);
    if (firstMatch) select(firstMatch);
    else view.dispatch({ selection: { anchor: view.state.selection.main.from } });
  }

  function goToNext() {
    if (text !== query.search) return searchNow();
    const nextMatch = matches.find(({ from }) => from >= cursorEnd) ?? matches[0];
    if (nextMatch) select(nextMatch);
  }

  function goToPrevious() {
    if (text !== query.search) return searchNow();
    const matchesBefore = matches.filter(({ to }) => to <= cursorStart);
    const previousMatch = matchesBefore.at(-1) ?? matches.at(-1);
    if (previousMatch) select(previousMatch);
  }

  function replaceCurrent() {
    const currentMatch = matches[currentIndex];
    if (text !== query.search || !currentMatch) return goToNext();

    const { from, to } = currentMatch;
    view.dispatch({ changes: { from, to, insert: newText } });
    const newMatches = findMatches(view.state.doc.toString(), text);
    const nextMatch = newMatches.find((match) => match.from >= from + newText.length) ?? newMatches[0];
    if (nextMatch) select(nextMatch);
  }

  function replaceAll() {
    if (text !== query.search) return searchNow();
    view.dispatch({ changes: matches.map(({ from, to }) => ({ from, to, insert: newText })) });
  }

  useEffect(() => input.current?.select(), []);

  useEffect(() => {
    if (text === query.search) return undefined;
    const timer = setTimeout(searchNow, searchDelayMs);
    return () => clearTimeout(timer);
  }, [text, query]);

  useEffect(() => {
    if (query.search === lastSearch.current) return;
    lastSearch.current = query.search;
    setText(query.search);
  }, [query]);

  function handleKeyDown(event: KeyboardEvent) {
    if (runScopeHandlers(view, event.nativeEvent, 'search-panel')) {
      event.preventDefault();
      return;
    }
    if (event.target !== input.current) return;
    const isPrevious = event.key === 'ArrowUp' || (event.key === 'Enter' && event.shiftKey);
    const isNext = event.key === 'ArrowDown' || event.key === 'Enter';
    if (!isPrevious && !isNext) return;
    event.preventDefault();
    if (isPrevious) goToPrevious();
    else goToNext();
  }

  return (
    <div role="search" className="@container px-4 py-1.5" onKeyDown={handleKeyDown}>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-1 gap-y-1.5 @max-xs:grid-cols-1">
        <SearchInput
          ref={input}
          // CodeMirror needs this to find the input
          main-field="true"
          icon={<SearchIcon />}
          label={strings.findInConfig}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <div className="flex items-center justify-end gap-1">
          <span className="min-w-16 px-1 text-center text-xs whitespace-nowrap text-muted-foreground" role="status">
            {query.search && getCountText(currentIndex, matches.length)}
          </span>
          <IconButton label={strings.previousMatch} size="smallIcon" disabled={!matches.length} onClick={goToPrevious}>
            <ChevronUpIcon />
          </IconButton>
          <IconButton label={strings.nextMatch} size="smallIcon" disabled={!matches.length} onClick={goToNext}>
            <ChevronDownIcon />
          </IconButton>
          {!state.readOnly && (
            <IconButton
              label={strings.replace}
              size="smallIcon"
              aria-expanded={isReplaceOpen}
              className={cn(isReplaceOpen && 'bg-accent text-brand')}
              onClick={() => setIsReplaceOpen(!isReplaceOpen)}
            >
              <ReplaceIcon />
            </IconButton>
          )}
          <IconButton label={strings.closeSearch} size="smallIcon" onClick={() => closeSearchPanel(view)}>
            <XIcon />
          </IconButton>
        </div>
        {isReplaceOpen && !state.readOnly && (
          <>
            <SearchInput
              icon={<ReplaceIcon />}
              label={strings.replaceWith}
              autoFocus
              value={newText}
              onChange={(event) => setNewText(event.target.value)}
              onKeyDown={(event) => { if (event.key === 'Enter') replaceCurrent(); }}
            />
            <div className="flex justify-end gap-1">
              <Button variant="ghost" size="small" disabled={!matches.length} onClick={replaceCurrent}>{strings.replace}</Button>
              <Button variant="ghost" size="small" disabled={!matches.length} onClick={replaceAll}>{strings.replaceAll}</Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export const jsonSearch = search({
  top: true,
  literal: true,
  createPanel(view) {
    const dom = document.createElement('div');
    const root = createRoot(dom);
    const render = (state: EditorState) => {
      root.render(<TooltipProvider><JsonSearchBar view={view} state={state} /></TooltipProvider>);
    };
    render(view.state);
    return {
      dom,
      top: true,
      update: (update) => render(update.state),
      // Wait until React finishes rendering
      destroy: () => { setTimeout(() => root.unmount()); },
    };
  },
});
