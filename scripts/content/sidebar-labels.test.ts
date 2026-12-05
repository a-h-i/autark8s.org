import { test, expect } from 'bun:test';
import { humanise, labelFolderGroups } from './sidebar-labels';

const link = (label: string, href: string) => ({ type: 'link', label, href });
const group = (label: string, entries: unknown[]) => ({ type: 'group', label, entries });

test('a folder group takes its index page title, else its capitalised name', () => {
  const sections = [
    group('Architecture', [
      link('Hosts', '/docs/v0.1/architecture/hosts/'),
      group('networking', [link('Addresses', '/docs/v0.1/architecture/networking/addresses/')]),
      group('research', [
        link('Talos images', '/docs/v0.1/architecture/research/talos-images/'),
        link('Research notes', '/docs/v0.1/architecture/research/'),
      ]),
    ]),
  ];
  const [arch] = labelFolderGroups(sections as never[]) as never as [{ label: string; entries: { label: string }[] }];
  expect(arch.label).toBe('Architecture');
  expect(arch.entries.map((e) => e.label)).toEqual(['Hosts', 'Networking', 'Research notes']);
});

test('nested folder groups are labelled too', () => {
  const sections = [group('Architecture', [group('storage', [group('object-storage', [link('S3', '/docs/v0.1/architecture/storage/object-storage/s3/')])])])];
  const [arch] = labelFolderGroups(sections as never[]) as never as [{ entries: { label: string; entries: { label: string }[] }[] }];
  expect(arch.entries[0].label).toBe('Storage');
  expect(arch.entries[0].entries[0].label).toBe('Object storage');
});

test('humanise turns hyphens and underscores into spaces', () => {
  expect(humanise('sign-in_and-roles')).toBe('Sign in and roles');
});
