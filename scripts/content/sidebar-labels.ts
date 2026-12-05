type Link = { type: 'link'; label: string; href: string };
type Group = { type: 'group'; label: string; entries: Entry[] };
type Entry = Link | Group | { type: string; [key: string]: unknown };

const isGroup = (e: Entry): e is Group => e.type === 'group';
const isLink = (e: Entry): e is Link => e.type === 'link';

export function humanise(name: string): string {
  const words = name.replace(/[-_]+/g, ' ').trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function folderLabel(group: Group): string {
  const suffix = `/${group.label}/`;
  const index = group.entries
    .filter(isLink)
    .filter((e) => e.href.endsWith(suffix))
    .sort((a, b) => a.href.length - b.href.length)[0];
  return index ? index.label : humanise(group.label);
}

// Labels every folder group below the section groups with its index page's title, else its humanised name.
export function labelFolderGroups<T extends Entry>(sections: T[]): T[] {
  const relabel = (entries: Entry[]): void => {
    for (const e of entries) {
      if (!isGroup(e)) continue;
      e.label = folderLabel(e);
      relabel(e.entries);
    }
  };
  for (const section of sections) if (isGroup(section)) relabel(section.entries);
  return sections;
}
