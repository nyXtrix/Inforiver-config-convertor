import { cn } from 'cn';
import { InfoIcon, SearchIcon, TriangleAlertIcon, XIcon } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { Dialog, DialogContent, DialogFooter, DialogTitle } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import strings from '@/constant/en-us.json';
import type { ChooseVisualsDialogProps } from '@/types/component.types';
import type { VisualSummary } from '@/types/visual.types';
import { describeVisual } from '@/utils/config';

const largeItemCount = 100;

interface VisualItem extends VisualSummary {
  index: number;
}

function countPages(count: number) {
  return (count === 1 ? strings.pageCountOne : strings.pageCount).replace('{count}', String(count));
}

function countVisuals(count: number) {
  return (count === 1 ? strings.visualCountOne : strings.visualCount).replace('{count}', String(count));
}

function matchesSearch({ page, title, fields, typeName }: VisualItem, searchText: string) {
  const visualText = [page, title, fields, typeName].join(' ').toLowerCase();
  return visualText.includes(searchText.trim().toLowerCase());
}

function listTypeNames(items: VisualItem[]) {
  const countByType = new Map<string, number>();
  items.forEach(({ typeName }) => countByType.set(typeName, (countByType.get(typeName) ?? 0) + 1));
  return [...countByType].map(([typeName, count]) => (count > 1 ? `${typeName} (${count})` : typeName)).join(', ');
}

export function ChooseVisualsDialog({ file, onCancel, onConfirm }: ChooseVisualsDialogProps) {
  const items = useMemo<VisualItem[]>(
    () => file.visuals.map((visual, index) => ({ ...describeVisual(visual), index })),
    [file.visuals],
  );
  const supportedItems = items.filter((item) => item.isSupported);
  const pageCount = new Set(items.map(({ page }) => page).filter(Boolean)).size;

  const listElement = useRef<HTMLDivElement>(null);
  const [listHeight, setListHeight] = useState<number>();
  const [searchText, setSearchText] = useState('');
  const [selectedIndexes, setSelectedIndexes] = useState(
    () => new Set(file.selectedIndexes ?? supportedItems.map(({ index }) => index)),
  );

  const visibleItems = items.filter((item) => matchesSearch(item, searchText));
  const visiblePages = [...new Set(visibleItems.map(({ page }) => page))];

  function search(newText: string) {
    // Keep the dialog size while searching
    if (!searchText) setListHeight(listElement.current?.offsetHeight);
    setSearchText(newText);
  }

  function selectItems(itemsToChange: VisualItem[], isSelected: boolean) {
    const newIndexes = new Set(selectedIndexes);
    itemsToChange.filter((item) => item.isSupported).forEach(({ index }) => {
      if (isSelected) newIndexes.add(index);
      else newIndexes.delete(index);
    });
    setSelectedIndexes(newIndexes);
  }

  function getGroupState(group: VisualItem[]) {
    const supportedGroup = group.filter((item) => item.isSupported);
    const selectedCount = supportedGroup.filter(({ index }) => selectedIndexes.has(index)).length;
    if (selectedCount === 0) return false;
    return selectedCount === supportedGroup.length ? true : 'indeterminate';
  }

  function renderVisual(item: VisualItem) {
    const { index, title, fields, typeName, addedItemCount } = item;
    const description = [title, fields].filter(Boolean).join(': ')
      || strings.visualNumber.replace('{number}', String(index + 1));

    return (
      <Checkbox
        key={index}
        className="rounded hover:bg-accent"
        checked={selectedIndexes.has(index)}
        onChange={(isChecked) => selectItems([item], isChecked)}
      >
        <span className="flex min-w-0 flex-1 flex-col wrap-anywhere">
          <span className="font-semibold">{typeName}</span>
          <span className="text-xs text-muted-foreground">{description}</span>
          {addedItemCount >= largeItemCount && (
            <span className="mt-0.5 flex gap-1 text-xs text-warning">
              <TriangleAlertIcon className="size-4 shrink-0" aria-hidden />
              {strings.visualLarge.replace('{count}', String(addedItemCount))}
            </span>
          )}
        </span>
      </Checkbox>
    );
  }

  function renderVisuals(group: VisualItem[], className?: string) {
    const unsupportedItems = group.filter((item) => !item.isSupported);
    return (
      <div className={cn('py-1', className)}>
        {group.filter((item) => item.isSupported).map(renderVisual)}
        {unsupportedItems.length > 0 && (
          <p className="flex gap-1 p-2 text-xs text-muted-foreground">
            <InfoIcon className="size-4 shrink-0" aria-hidden />
            {strings.visualsUnsupported.replace('{visuals}', () => listTypeNames(unsupportedItems))}
          </p>
        )}
      </div>
    );
  }

  function renderPage(page: string | undefined) {
    const group = visibleItems.filter((item) => item.page === page);
    if (!pageCount) return <div key="visuals">{renderVisuals(group)}</div>;

    const pageName = page ?? strings.markdownUnknownPage;
    const hasCheckbox = pageCount > 1 && group.some((item) => item.isSupported);
    return (
      <div key={pageName} role="group" aria-label={pageName}>
        <div className="sticky top-0 z-10 flex items-center justify-between bg-muted pr-2">
          {hasCheckbox ? (
            <Checkbox checked={getGroupState(group)} onChange={(isChecked) => selectItems(group, isChecked)}>
              <span className="font-semibold">{pageName}</span>
            </Checkbox>
          ) : (
            <span className="p-2 font-semibold">{pageName}</span>
          )}
          <span className="text-xs text-muted-foreground">{countVisuals(group.length)}</span>
        </div>
        {renderVisuals(group, cn(pageCount > 1 && 'pl-6'))}
      </div>
    );
  }

  return (
    <Dialog open onOpenChange={(isOpen) => { if (!isOpen) onCancel(); }}>
      <DialogContent className="max-w-160 overflow-hidden">
        <DialogTitle>{strings.chooseVisualsTitle}</DialogTitle>
        <p className="text-muted-foreground wrap-anywhere">
          {file.name}: {pageCount > 0 && `${countPages(pageCount)}, `}{countVisuals(items.length)}
        </p>

        <div className="relative my-1 shrink-0">
          <SearchIcon className="absolute top-2 left-2.5 size-4 text-muted-foreground" aria-hidden />
          <Input
            className="px-8"
            placeholder={strings.searchVisuals}
            aria-label={strings.searchVisuals}
            value={searchText}
            onChange={(event) => search(event.target.value)}
          />
          {searchText && (
            <Button
              variant="ghost"
              size="smallIcon"
              className="absolute top-1 right-1"
              aria-label={strings.clearSearch}
              onClick={() => setSearchText('')}
            >
              <XIcon />
            </Button>
          )}
        </div>

        <div className="flex min-h-0 flex-col">
          {supportedItems.length > 0 && (
            <div className="flex items-center justify-between pr-2">
              <Checkbox
                checked={getGroupState(visibleItems)}
                disabled={!visibleItems.some((item) => item.isSupported)}
                onChange={(isChecked) => selectItems(visibleItems, isChecked)}
              >
                {strings.selectAll}
              </Checkbox>
              <span className="text-xs text-muted-foreground" role="status">
                {strings.selectedCount
                  .replace('{selected}', String(selectedIndexes.size))
                  .replace('{total}', String(supportedItems.length))}
              </span>
            </div>
          )}
          <div
            ref={listElement}
            className="min-h-0 overflow-y-auto border-y"
            style={{ height: searchText ? listHeight : undefined }}
          >
            {visiblePages.map(renderPage)}
            {!visibleItems.length && <p className="p-6 text-center text-muted-foreground">{strings.noMatchingVisuals}</p>}
          </div>
        </div>

        <DialogFooter>
          <Button onClick={onCancel}>{strings.cancel}</Button>
          <Button
            variant="primary"
            disabled={!selectedIndexes.size}
            onClick={() => onConfirm([...selectedIndexes].sort((first, second) => first - second))}
          >
            {strings.generate}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
