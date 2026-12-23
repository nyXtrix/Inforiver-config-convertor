import strings from '../../constant/en-us.json';

export interface VisualBrief {
  markdown: string;
  page?: string;
  pageNumber?: number;
}

const visualSeparator = '\n\n---\n\n';

/** Demotes ATX headings by one level, leaving fenced code untouched. */
function demoteHeadings(markdown: string) {
  let fence = '';
  return markdown.split('\n').map((line) => {
    const marker = /^\s{0,3}(`{3,}|~{3,})/.exec(line)?.[1];
    if (marker) {
      if (!fence) fence = marker;
      else if (marker[0] === fence[0] && marker.length >= fence.length) fence = '';
      return line;
    }
    return !fence && /^#{1,5}\s/.test(line) ? `#${line}` : line;
  }).join('\n');
}

/** Joins per-visual briefs; PBIX briefs are grouped under a heading per report page. */
export function combineBriefs(briefs: VisualBrief[]) {
  if (!briefs.some((brief) => brief.page)) return briefs.map((brief) => brief.markdown).join(visualSeparator);

  const sections: { page: string; pageNumber?: number; briefs: string[] }[] = [];
  for (const brief of briefs) {
    const page = brief.page ?? strings.markdownUnknownPage;
    const last = sections.at(-1);
    if (last?.page === page && last.pageNumber === brief.pageNumber) last.briefs.push(demoteHeadings(brief.markdown));
    else sections.push({ page, pageNumber: brief.pageNumber, briefs: [demoteHeadings(brief.markdown)] });
  }

  return sections
    .map(({ page, briefs: pageBriefs }) => [
      `# ${strings.markdownPageHeading.replace('{page}', () => page)}`,
      pageBriefs.join(visualSeparator),
    ].join('\n\n'))
    .join(visualSeparator);
}
