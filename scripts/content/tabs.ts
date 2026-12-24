const OPEN = '<!-- tabs -->';
const CLOSE = '<!-- /tabs -->';
const FENCE = /^\s*(```|~~~)/;
const LABEL = /^\*\*([^*]+)\*\*(?:\s+\([^)]*\))?$/;

export class TabsError extends Error {
  constructor(
    readonly line: number,
    message: string,
  ) {
    super(message);
  }
}

type Tab = { label: string; line: number; body: string[] };

const escape = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const blank = (line: string | undefined) => line === undefined || line.trim() === '';

function parseTabs(inner: string[], first: number): Tab[] {
  const tabs: Tab[] = [];
  let fenced = false;
  inner.forEach((text, i) => {
    const line = first + i;
    if (FENCE.test(text)) fenced = !fenced;
    const label = !fenced && blank(inner[i - 1]) && blank(inner[i + 1]) ? LABEL.exec(text.trim()) : null;
    if (label) tabs.push({ label: label[1].trim(), line, body: [] });
    else if (tabs.length) tabs.at(-1)!.body.push(text);
    else if (!blank(text)) throw new TabsError(line, 'content before the first tab label');
  });
  return tabs;
}

// The group's own lines carry the opening marker's indentation; the tabs' bodies keep theirs.
function render(tabs: Tab[], group: number, indent: string): string {
  const id = (n: number, part: string) => `tabs-${group}-${n}-${part}`;
  const list = tabs.map(
    (tab, n) =>
      `<button type="button" role="tab" id="${id(n, 'tab')}" aria-controls="${id(n, 'panel')}">${escape(tab.label)}</button>`,
  );
  const panels = tabs.flatMap((tab, n) => [
    `${indent}<section class="tabs-panel" role="tabpanel" id="${id(n, 'panel')}" aria-labelledby="${id(n, 'tab')}">`,
    `${indent}<p class="tabs-label">${escape(tab.label)}</p>`,
    '',
    ...tab.body,
    '',
    `${indent}</section>`,
  ]);
  return [
    `${indent}<div class="tabs" data-tabs>`,
    `${indent}<div class="tabs-list not-content" role="tablist" hidden>${list.join('')}</div>`,
    ...panels,
    `${indent}</div>`,
  ].join('\n');
}

// Replaces each `<!-- tabs -->` group with tablist and panel HTML around the tabs' own Markdown; throws a TabsError on a malformed group.
export function tabGroups(markdown: string): string {
  if (!markdown.includes(OPEN) && !markdown.includes(CLOSE)) return markdown;
  const lines = markdown.split('\n');
  const out: string[] = [];
  let fenced = false;
  let group = 0;
  for (let i = 0; i < lines.length; i++) {
    const text = lines[i].trim();
    if (FENCE.test(text)) fenced = !fenced;
    if (fenced || (text !== OPEN && text !== CLOSE)) {
      out.push(lines[i]);
      continue;
    }
    if (text === CLOSE) throw new TabsError(i + 1, `${CLOSE} without an opening ${OPEN}`);
    const end = lines.findIndex((line, j) => j > i && [OPEN, CLOSE].includes(line.trim()));
    if (end === -1 || lines[end].trim() === OPEN) throw new TabsError(i + 1, `${OPEN} has no closing ${CLOSE}`);
    const tabs = parseTabs(lines.slice(i + 1, end), i + 2);
    if (!tabs.length) throw new TabsError(i + 1, 'tab group has no tab label (a paragraph that is only a bold label)');
    const empty = tabs.find((tab) => tab.body.every(blank));
    if (empty) throw new TabsError(empty.line, `tab "${empty.label}" has no content`);
    out.push(render(tabs, ++group, /^\s*/.exec(lines[i])![0]));
    i = end;
  }
  return out.join('\n');
}
