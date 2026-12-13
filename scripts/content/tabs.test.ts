import { expect, test } from 'bun:test';
import { tabGroups, TabsError } from './tabs';

const group = (body: string) => `before\n\n<!-- tabs -->\n${body}\n<!-- /tabs -->\n\nafter\n`;
const failure = (markdown: string): TabsError => {
  try {
    tabGroups(markdown);
  } catch (error) {
    return error as TabsError;
  }
  throw new Error('expected a TabsError');
};

test('a page without a group is returned as it is', () => {
  const page = '# Page\n\n**Bold** paragraph.\n';
  expect(tabGroups(page)).toBe(page);
});

test('each label becomes a tab and the first tab list holds both', () => {
  const out = tabGroups(group('**mise** (default)\n\nUse mise.\n\n**Release archive**\n\nDownload it.\n'));
  expect(out).toContain('role="tablist"');
  expect(out.match(/role="tab"/g)).toHaveLength(2);
  expect(out).toContain('>mise</button>');
  expect(out).toContain('>Release archive</button>');
  expect(out).not.toContain('(default)');
  expect(out).toStartWith('before\n\n<div class="tabs" data-tabs>');
  expect(out).toEndWith('</div>\n\nafter\n');
});

test('a tab keeps its Markdown, code blocks included, and a label inside a code block is not a tab', () => {
  const out = tabGroups(
    group(
      '**mise**\n\nRun:\n\n```sh\nmise use -g x\n\n**not a tab**\n\n```\n\n- one\n- two\n\n**Archive**\n\nPlain.\n',
    ),
  );
  expect(out).toContain('```sh\nmise use -g x\n\n**not a tab**\n\n```');
  expect(out).toContain('- one\n- two');
  expect(out.match(/role="tab"/g)).toHaveLength(2);
});

test('a bold paragraph with other text stays content', () => {
  const out = tabGroups(group('**mise**\n\n**Note:** run it twice.\n'));
  expect(out.match(/role="tab"/g)).toHaveLength(1);
  expect(out).toContain('**Note:** run it twice.');
});

test('panels and tabs point at each other, with ids that differ per group', () => {
  const out = tabGroups(
    `<!-- tabs -->\n**A**\n\na\n<!-- /tabs -->\n\ntext\n\n<!-- tabs -->\n**B**\n\nb\n<!-- /tabs -->\n`,
  );
  expect(out.match(/data-tabs/g)).toHaveLength(2);
  expect(out).toContain('id="tabs-1-0-tab" aria-controls="tabs-1-0-panel"');
  expect(out).toContain('id="tabs-2-0-panel" aria-labelledby="tabs-2-0-tab"');
  expect(out).toContain('\n\ntext\n\n');
});

test('labels are escaped', () => {
  expect(tabGroups(group('**a <b> & "c"**\n\nbody\n'))).toContain('a &lt;b&gt; &amp; &quot;c&quot;</button>');
});

test('markers inside a code block are left alone', () => {
  const page = '```md\n<!-- tabs -->\n```\n';
  expect(tabGroups(page)).toBe(page);
});

test('a group without a closing marker names the line of its opening', () => {
  expect(failure('a\n\n<!-- tabs -->\n**A**\n\nbody\n').message).toBe('<!-- tabs --> has no closing <!-- /tabs -->');
});

test('a group opened inside another has no closing marker of its own', () => {
  expect(failure('<!-- tabs -->\n**A**\n\nx\n<!-- tabs -->\n**B**\n\ny\n<!-- /tabs -->\n').line).toBe(1);
});

test('a closing marker alone fails', () => {
  expect(failure('a\n<!-- /tabs -->\n').line).toBe(2);
});

test('a group without a label fails', () => {
  expect(failure(group('Just text.\n')).line).toBe(4);
  expect(failure('<!-- tabs -->\n<!-- /tabs -->\n').message).toContain('no tab label');
});

test('content before the first label fails at its line', () => {
  expect(failure(group('Intro.\n\n**A**\n\nbody\n')).line).toBe(4);
});

test('a label with nothing after it fails at the label', () => {
  const error = failure(group('**A**\n\nbody\n\n**B**\n\n'));
  expect(error.line).toBe(8);
  expect(error.message).toContain('tab "B" has no content');
});

test('a group inside a list item carries its marker indentation and the bodies keep theirs', () => {
  const out = tabGroups(
    '1. Install:\n\n   <!-- tabs -->\n   **A**\n\n   ```sh\n   a\n   ```\n\n   **B**\n\n   b\n   <!-- /tabs -->\n\n2. Run.\n',
  );
  const lines = out.split('\n');
  expect(lines.filter((line) => line !== '' && !line.startsWith('   ') && !/^\d\. /.test(line))).toEqual([]);
  expect(lines).toContain('   <div class="tabs" data-tabs>');
  expect(lines).toContain('   </div>');
  expect(lines).toContain('   ```sh');
  expect(out).toEndWith('   </div>\n\n2. Run.\n');
});

test('a label inside an indented code block is not a tab', () => {
  const out = tabGroups(
    '- item\n\n  <!-- tabs -->\n  **A**\n\n  ```md\n\n  **not a tab**\n\n  ```\n  <!-- /tabs -->\n',
  );
  expect(out.match(/role="tab"/g)).toHaveLength(1);
});
