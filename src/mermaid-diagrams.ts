import { createHash } from 'node:crypto';
import { fromHtmlIsomorphic } from 'hast-util-from-html-isomorphic';
import { createMermaidRenderer, type MermaidRenderer } from 'mermaid-isomorphic';

const RENDER_CSS = new URL('./styles/mermaid-render.css', import.meta.url);
const MERMAID_CONFIG = {
  theme: 'base',
  fontFamily: 'Inter, sans-serif',
  flowchart: { subGraphTitleMargin: { top: 4, bottom: 12 } },
} as const;

let renderer: MermaidRenderer | undefined;

type Pre = {
  tagName: string;
  children: {
    type: string;
    tagName?: string;
    data?: { lang?: string };
    children?: { type: string; value?: string }[];
  }[];
};

const mermaidSource = (pre: Pre): string | undefined => {
  const [code, ...rest] = pre.children;
  if (rest.length || code?.tagName !== 'code' || code.data?.lang !== 'mermaid') return undefined;
  return code.children?.map((child) => child.value ?? '').join('');
};

// Renders each ```mermaid block to an inline <svg> at build time, before Expressive Code sees the block.
export const mermaidDiagrams = (ctx: { source: string; fileURL: URL | undefined }) =>
  ctx.source.includes('```mermaid') && {
    name: 'autark8s-mermaid',
    element: {
      filter: ['pre'],
      async visit(node) {
        const source = mermaidSource(node as Pre);
        if (source === undefined) return;
        renderer ??= createMermaidRenderer();
        const prefix = `mermaid-${createHash('sha256').update(source).digest('hex').slice(0, 8)}`;
        const [result] = await renderer([source], { css: RENDER_CSS, mermaidConfig: MERMAID_CONFIG, prefix });
        if (result.status === 'rejected')
          throw new Error(`Mermaid diagram in ${ctx.fileURL?.pathname ?? 'a page'}: ${result.reason}`);
        return {
          type: 'element',
          tagName: 'figure',
          properties: { className: ['mermaid-diagram'], style: `--mermaid-width: ${result.value.width}px` },
          children: fromHtmlIsomorphic(result.value.svg, { fragment: true }).children,
        };
      },
    },
  };
