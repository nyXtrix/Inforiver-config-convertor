import skill from './SKILL.md';

declare const require: {
  context(directory: string, recursive: boolean, filter: RegExp): {
    keys(): string[];
    (path: string): string;
  };
};

const references = require.context('./references', false, /\.md$/);

export const configToMarkdownSkill = [
  skill.trim(),
  ...references.keys()
    .sort((left, right) => left.localeCompare(right))
    .map((path) => `## Reference: ${path.slice(2)}\n\n${references(path).trim()}`),
].join('\n\n');
