import { Fragment, type ReactNode } from 'react';
import strings from '../../constant/en-us.json';
import { useMarkdownViewStyles } from '../../styles/MarkdownView.styles';
import type { MarkdownViewProps } from '../../types/utils.types';

type Align = 'left' | 'center' | 'right' | undefined;

interface ListLine {
  indent: number;
  ordered: boolean;
  text: string;
}

interface ListNode {
  text: string;
  children: ReactNode[];
}

const fencePattern = /^\s*(```|~~~)/;
const headingPattern = /^(#{1,6})\s+(.*?)\s*#*\s*$/;
const rulePattern = /^\s*([-*_])(\s*\1){2,}\s*$/;
const listPattern = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
const tableDividerPattern = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;
const inlinePattern =
  /(`+)([\s\S]*?[^`])\1(?!`)|\*\*(.+?)\*\*|__(.+?)__|\[([^\]]+)\]\(([^)\s]+)\)|\*([^*\s](?:[^*]*?[^*\s])?)\*|(?<![\p{L}\p{N}])_([^_\s](?:[^_]*?[^_\s])?)_(?![\p{L}\p{N}])/gu;

function isSafeHref(href: string) {
  return /^(https?:|mailto:)/i.test(href);
}

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let index = 0;

  for (const match of text.matchAll(inlinePattern)) {
    const start = match.index ?? 0;
    if (start > lastIndex) nodes.push(text.slice(lastIndex, start));
    const key = `${keyPrefix}-${index++}`;
    const [, , code, bold, boldAlt, linkText, href, italic, italicAlt] = match;

    if (code !== undefined) nodes.push(<code key={key}>{code.trim()}</code>);
    else if (bold !== undefined || boldAlt !== undefined) nodes.push(<strong key={key}>{renderInline(bold ?? boldAlt, key)}</strong>);
    else if (linkText !== undefined) {
      nodes.push(isSafeHref(href)
        ? <a key={key} href={href} target="_blank" rel="noopener noreferrer">{renderInline(linkText, key)}</a>
        : <Fragment key={key}>{renderInline(linkText, key)}</Fragment>);
    } else nodes.push(<em key={key}>{renderInline(italic ?? italicAlt, key)}</em>);

    lastIndex = start + match[0].length;
  }

  if (lastIndex < text.length) nodes.push(text.slice(lastIndex));
  return nodes;
}

function splitRow(line: string) {
  const trimmed = line.trim().replace(/^\|/, '').replace(/(?<!\\)\|$/, '');
  return trimmed.split(/(?<!\\)\|/).map((cell) => cell.trim().replace(/\\\|/g, '|'));
}

function parseAlign(cell: string): Align {
  const left = cell.startsWith(':');
  const right = cell.endsWith(':');
  if (left && right) return 'center';
  if (right) return 'right';
  return left ? 'left' : undefined;
}

function buildList(lines: ListLine[], start: number, key: string): [ReactNode, number] {
  const baseIndent = lines[start].indent;
  const items: ListNode[] = [];
  let i = start;

  while (i < lines.length && lines[i].indent >= baseIndent) {
    if (lines[i].indent > baseIndent && items.length > 0) {
      const [child, next] = buildList(lines, i, `${key}-${i}`);
      items[items.length - 1].children.push(child);
      i = next;
      continue;
    }
    items.push({ text: lines[i].text, children: [] });
    i++;
  }

  const ListTag = lines[start].ordered ? 'ol' : 'ul';
  return [
    <ListTag key={key}>
      {items.map((item, itemIndex) => (
        <li key={itemIndex}>
          {renderInline(item.text, `${key}-${itemIndex}`)}
          {item.children}
        </li>
      ))}
    </ListTag>,
    i,
  ];
}

function isBlockStart(line: string, nextLine: string | undefined) {
  return fencePattern.test(line)
    || headingPattern.test(line)
    || rulePattern.test(line)
    || listPattern.test(line)
    || /^\s*>/.test(line)
    || (line.includes('|') && nextLine !== undefined && tableDividerPattern.test(nextLine));
}

function renderBlocks(markdown: string, keyPrefix = 'md'): ReactNode[] {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  const blocks: ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const key = `${keyPrefix}-${i}`;

    if (!line.trim()) {
      i++;
      continue;
    }

    const fence = line.match(fencePattern);
    if (fence) {
      const code: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith(fence[1])) code.push(lines[i++]);
      i++;
      blocks.push(<pre key={key}><code>{code.join('\n')}</code></pre>);
      continue;
    }

    const heading = line.match(headingPattern);
    if (heading) {
      const HeadingTag = `h${heading[1].length}` as 'h1';
      blocks.push(<HeadingTag key={key}>{renderInline(heading[2], key)}</HeadingTag>);
      i++;
      continue;
    }

    if (rulePattern.test(line)) {
      blocks.push(<hr key={key} />);
      i++;
      continue;
    }

    if (/^\s*>/.test(line)) {
      const quoted: string[] = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) quoted.push(lines[i++].replace(/^\s*>\s?/, ''));
      blocks.push(<blockquote key={key}>{renderBlocks(quoted.join('\n'), key)}</blockquote>);
      continue;
    }

    if (line.includes('|') && i + 1 < lines.length && tableDividerPattern.test(lines[i + 1])) {
      const header = splitRow(line);
      const aligns = splitRow(lines[i + 1]).map(parseAlign);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && lines[i].includes('|') && lines[i].trim()) rows.push(splitRow(lines[i++]));
      blocks.push(
        <div key={key} role="region" aria-label={strings.markdownTable} tabIndex={0}>
          <table>
            <thead>
              <tr>{header.map((cell, c) => <th key={c} style={{ textAlign: aligns[c] }}>{renderInline(cell, `${key}-h${c}`)}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((row, r) => (
                <tr key={r}>
                  {header.map((_, c) => <td key={c} style={{ textAlign: aligns[c] }}>{renderInline(row[c] ?? '', `${key}-${r}-${c}`)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    if (listPattern.test(line)) {
      const items: ListLine[] = [];
      while (i < lines.length) {
        const item = lines[i].match(listPattern);
        if (item) {
          items.push({ indent: item[1].replace(/\t/g, '    ').length, ordered: /\d/.test(item[2]), text: item[3] });
          i++;
        } else if (lines[i].trim() && /^\s+/.test(lines[i]) && items.length > 0) {
          items[items.length - 1].text += ` ${lines[i++].trim()}`;
        } else if (!lines[i].trim() && i + 1 < lines.length && listPattern.test(lines[i + 1])) {
          i++;
        } else break;
      }
      for (let start = 0; start < items.length;) {
        const [list, next] = buildList(items, start, `${key}-${start}`);
        blocks.push(list);
        start = next;
      }
      continue;
    }

    const paragraph: string[] = [line.trim()];
    i++;
    while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i], lines[i + 1])) paragraph.push(lines[i++].trim());
    blocks.push(<p key={key}>{renderInline(paragraph.join(' '), key)}</p>);
  }

  return blocks;
}

/** Renders Markdown as React elements; raw HTML is shown as text, never injected. */
export function MarkdownView({ markdown }: MarkdownViewProps) {
  const styles = useMarkdownViewStyles();
  return <div className={styles.root}>{renderBlocks(markdown)}</div>;
}
