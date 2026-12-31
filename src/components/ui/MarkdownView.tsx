import { createElement, Fragment, type ReactNode } from 'react';
import strings from '@/constant/en-us.json';
import type { MarkdownViewProps } from '@/types/component.types';

type Alignment = 'left' | 'center' | 'right' | undefined;

interface ListLine {
  indent: number;
  isNumbered: boolean;
  number?: number;
  text: string;
}

interface ListItem {
  text: string;
  innerLists: ReactNode[];
}

interface Block {
  node: ReactNode;
  nextLine: number;
}

const codeFencePattern = /^\s*(```|~~~)/;
const headingPattern = /^(#{1,6})\s+(.*?)\s*#*\s*$/;
const dividerPattern = /^\s*([-*_])(\s*\1){2,}\s*$/;
const quotePattern = /^\s*>/;
const listPattern = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
const tableDividerPattern = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;
const inlinePattern =
  /(`+)([\s\S]*?[^`])\1(?!`)|\*\*(.+?)\*\*|__(.+?)__|\[([^\]]+)\]\(([^)\s]+)\)|\*([^*\s](?:[^*]*?[^*\s])?)\*|(?<![\p{L}\p{N}])_([^_\s](?:[^_]*?[^_\s])?)_(?![\p{L}\p{N}])/gu;

// Block unsafe links such as javascript:
function isSafeLink(link: string) {
  return /^(https?:|mailto:)/i.test(link);
}

function renderInlineMatch(match: RegExpMatchArray, key: string): ReactNode {
  const [, , code, bold, boldUnderscore, linkText, link, italic, italicUnderscore] = match;
  const boldText = bold ?? boldUnderscore;

  if (code !== undefined) return <code key={key}>{code.trim()}</code>;
  if (boldText !== undefined) return <strong key={key}>{renderInline(boldText, key)}</strong>;
  if (linkText === undefined) return <em key={key}>{renderInline(italic ?? italicUnderscore, key)}</em>;
  if (!isSafeLink(link)) return <Fragment key={key}>{renderInline(linkText, key)}</Fragment>;
  return <a key={key} href={link} target="_blank" rel="noopener noreferrer">{renderInline(linkText, key)}</a>;
}

function renderInline(text: string, parentKey: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let textStart = 0;

  for (const [index, match] of [...text.matchAll(inlinePattern)].entries()) {
    if (match.index > textStart) nodes.push(text.slice(textStart, match.index));
    nodes.push(renderInlineMatch(match, `${parentKey}-${index}`));
    textStart = match.index + match[0].length;
  }
  if (textStart < text.length) nodes.push(text.slice(textStart));
  return nodes;
}

function isTableStart(lines: string[], lineIndex: number) {
  const nextLine = lines[lineIndex + 1];
  return lines[lineIndex].includes('|') && nextLine !== undefined && tableDividerPattern.test(nextLine);
}

function isBlockStart(lines: string[], lineIndex: number) {
  const blockPatterns = [codeFencePattern, headingPattern, dividerPattern, listPattern, quotePattern];
  return blockPatterns.some((pattern) => pattern.test(lines[lineIndex])) || isTableStart(lines, lineIndex);
}

function renderCodeBlock(lines: string[], start: number, key: string): Block | undefined {
  const fence = codeFencePattern.exec(lines[start])?.[1];
  if (!fence) return undefined;

  const codeStart = start + 1;
  let codeEnd = codeStart;
  while (codeEnd < lines.length && !lines[codeEnd].trim().startsWith(fence)) codeEnd++;
  const code = lines.slice(codeStart, codeEnd).join('\n');
  return { node: <pre key={key}><code>{code}</code></pre>, nextLine: codeEnd + 1 };
}

function renderHeading(lines: string[], start: number, key: string): Block | undefined {
  const heading = headingPattern.exec(lines[start]);
  if (!heading) return undefined;

  const [, hashes, text] = heading;
  return { node: createElement(`h${hashes.length}`, { key }, renderInline(text, key)), nextLine: start + 1 };
}

function renderDivider(lines: string[], start: number, key: string): Block | undefined {
  return dividerPattern.test(lines[start]) ? { node: <hr key={key} />, nextLine: start + 1 } : undefined;
}

function renderQuote(lines: string[], start: number, key: string): Block | undefined {
  let end = start;
  while (end < lines.length && quotePattern.test(lines[end])) end++;
  if (end === start) return undefined;

  const text = lines.slice(start, end).map((line) => line.replace(/^\s*>\s?/, '')).join('\n');
  return { node: <blockquote key={key}>{renderBlocks(text, key)}</blockquote>, nextLine: end };
}

function splitTableRow(line: string) {
  const row = line.trim().replace(/^\|/, '').replace(/(?<!\\)\|$/, '');
  return row.split(/(?<!\\)\|/).map((cell) => cell.trim().replace(/\\\|/g, '|'));
}

function getAlignment(dividerCell: string): Alignment {
  const hasLeftColon = dividerCell.startsWith(':');
  const hasRightColon = dividerCell.endsWith(':');
  if (hasLeftColon && hasRightColon) return 'center';
  if (hasRightColon) return 'right';
  return hasLeftColon ? 'left' : undefined;
}

function renderTable(lines: string[], start: number, key: string): Block | undefined {
  if (!isTableStart(lines, start)) return undefined;

  const headerCells = splitTableRow(lines[start]);
  const alignments = splitTableRow(lines[start + 1]).map(getAlignment);
  const rowsStart = start + 2;
  let rowsEnd = rowsStart;
  while (rowsEnd < lines.length && lines[rowsEnd].includes('|')) rowsEnd++;
  const rows = lines.slice(rowsStart, rowsEnd).map(splitTableRow);

  const node = (
    <div key={key} role="region" aria-label={strings.markdownTable} tabIndex={0}>
      <table>
        <thead>
          <tr>
            {headerCells.map((cell, column) => (
              <th key={column} style={{ textAlign: alignments[column] }}>{renderInline(cell, `${key}-h${column}`)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((cells, row) => (
            <tr key={row}>
              {headerCells.map((_, column) => (
                <td key={column} style={{ textAlign: alignments[column] }}>
                  {renderInline(cells[column] ?? '', `${key}-${row}-${column}`)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
  return { node, nextLine: rowsEnd };
}

function readListLines(lines: string[], start: number): { listLines: ListLine[]; nextLine: number } {
  const listLines: ListLine[] = [];
  let lineIndex = start;

  for (; lineIndex < lines.length; lineIndex++) {
    const line = lines[lineIndex];
    const listItem = listPattern.exec(line);
    const isContinuedText = line.trim() !== '' && /^\s+/.test(line);
    const isGapBetweenItems = line.trim() === '' && listPattern.test(lines[lineIndex + 1] ?? '');

    if (listItem) {
      const [, spaces, marker, text] = listItem;
      const isNumbered = /\d/.test(marker);
      listLines.push({
        indent: spaces.replace(/\t/g, '    ').length,
        isNumbered,
        number: isNumbered ? parseInt(marker, 10) : undefined,
        text,
      });
    } else if (isContinuedText) {
      listLines[listLines.length - 1].text += ` ${line.trim()}`;
    } else if (!isGapBetweenItems) {
      break;
    }
  }
  return { listLines, nextLine: lineIndex };
}

function renderListLevel(listLines: ListLine[], start: number, key: string): Block {
  const { indent, isNumbered, number } = listLines[start];
  const items: ListItem[] = [];
  let lineIndex = start;

  while (lineIndex < listLines.length && listLines[lineIndex].indent >= indent) {
    const line = listLines[lineIndex];
    if (line.indent > indent) {
      const innerList = renderListLevel(listLines, lineIndex, `${key}-${lineIndex}`);
      items[items.length - 1].innerLists.push(innerList.node);
      lineIndex = innerList.nextLine;
    } else if (line.isNumbered !== isNumbered) {
      break;
    } else {
      items.push({ text: line.text, innerLists: [] });
      lineIndex++;
    }
  }

  const listItems = items.map((item, index) => (
    <li key={index}>
      {renderInline(item.text, `${key}-${index}`)}
      {item.innerLists}
    </li>
  ));
  const node = isNumbered ? <ol key={key} start={number}>{listItems}</ol> : <ul key={key}>{listItems}</ul>;
  return { node, nextLine: lineIndex };
}

function renderList(lines: string[], start: number, key: string): Block | undefined {
  if (!listPattern.test(lines[start])) return undefined;

  const { listLines, nextLine } = readListLines(lines, start);
  const lists: ReactNode[] = [];
  let listStart = 0;
  while (listStart < listLines.length) {
    const list = renderListLevel(listLines, listStart, `${key}-${listStart}`);
    lists.push(list.node);
    listStart = list.nextLine;
  }
  return { node: <Fragment key={key}>{lists}</Fragment>, nextLine };
}

function renderParagraph(lines: string[], start: number, key: string): Block {
  let end = start + 1;
  while (end < lines.length && lines[end].trim() && !isBlockStart(lines, end)) end++;
  const text = lines.slice(start, end).map((line) => line.trim()).join(' ');
  return { node: <p key={key}>{renderInline(text, key)}</p>, nextLine: end };
}

function renderBlock(lines: string[], start: number, key: string): Block {
  return renderCodeBlock(lines, start, key)
    ?? renderHeading(lines, start, key)
    ?? renderDivider(lines, start, key)
    ?? renderQuote(lines, start, key)
    ?? renderTable(lines, start, key)
    ?? renderList(lines, start, key)
    ?? renderParagraph(lines, start, key);
}

function renderBlocks(markdown: string, parentKey = 'markdown'): ReactNode[] {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  const nodes: ReactNode[] = [];
  let lineIndex = 0;

  while (lineIndex < lines.length) {
    if (!lines[lineIndex].trim()) {
      lineIndex++;
      continue;
    }
    const block = renderBlock(lines, lineIndex, `${parentKey}-${lineIndex}`);
    nodes.push(block.node);
    lineIndex = block.nextLine;
  }
  return nodes;
}

export function MarkdownView({ markdown }: MarkdownViewProps) {
  return <div className="markdown">{renderBlocks(markdown)}</div>;
}
