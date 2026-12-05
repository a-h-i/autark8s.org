import { stringify } from 'yaml';

export type PageMeta = { banner?: string; canonical?: string; order?: number };

const FENCE = /^(```|~~~)/;
const H1 = /^# (.*)$/;

// Index of the first level-1 heading outside fenced code, or -1.
function headingIndex(lines: string[]): number {
  let fenced = false;
  for (let i = 0; i < lines.length; i++) {
    if (FENCE.test(lines[i])) fenced = !fenced;
    else if (!fenced && H1.test(lines[i])) return i;
  }
  return -1;
}

// Plain text of the first level-1 heading, or '' when there is none.
export function titleOf(markdown: string): string {
  const lines = markdown.split('\n');
  const index = headingIndex(lines);
  if (index === -1) return '';
  return lines[index]
    .replace(H1, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/(\*\*|__|\*|_)(.+?)\1/g, '$2')
    .trim();
}

// The page with Starlight front matter; the first level-1 heading moves into the title.
export function toPage(markdown: string, fm: PageMeta): string {
  const lines = markdown.split('\n');
  const index = headingIndex(lines);
  const title = titleOf(markdown);
  let body = lines;
  if (index !== -1) {
    const drop = lines[index + 1] === '' ? 2 : 1;
    body = [...lines.slice(0, index), ...lines.slice(index + drop)];
  }

  const data: Record<string, unknown> = { title };
  if (fm.banner !== undefined) data.banner = { content: fm.banner };
  if (fm.canonical !== undefined) {
    data.head = [{ tag: 'link', attrs: { rel: 'canonical', href: fm.canonical } }];
  }
  if (fm.order !== undefined) data.sidebar = { order: fm.order };
  return `---\n${stringify(data)}---\n${body.join('\n')}`;
}
