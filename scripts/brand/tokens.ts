export type Tokens = Record<string, string>;
export type Themes = { dark: Tokens; light: Tokens };

const DARK = ':root';
const LIGHT = "[data-theme='light']";

const customProperties = (body: string): Tokens => {
  const tokens: Tokens = {};
  for (const declaration of body.split(';')) {
    const [, name, value] = /^\s*--([\w-]+)\s*:([\s\S]+)$/.exec(declaration) ?? [];
    if (name) tokens[name] = value.trim().replace(/\s+/g, ' ');
  }
  return tokens;
};

// Every token in both themes, named without its leading dashes; a value is the CSS text of tokens.css.
export function themes(css: string): Themes {
  const blocks = new Map<string, Tokens>();
  const rest = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/([^{}]+)\{([^{}]*)\}/g, (_, selector: string, body) => {
    const name = selector.trim().replaceAll('"', "'");
    if (blocks.has(name)) throw new Error(`tokens.css has two ${name} blocks`);
    blocks.set(name, customProperties(body as string));
    return '';
  });
  const dark = blocks.get(DARK);
  const light = blocks.get(LIGHT);
  if (!dark || !light || blocks.size !== 2 || rest.trim()) {
    throw new Error(`tokens.css must hold exactly the blocks ${DARK} and ${LIGHT}`);
  }
  const unknown = Object.keys(light).filter((name) => !(name in dark));
  if (unknown.length) throw new Error(`tokens.css sets only in ${LIGHT}: ${unknown.join(', ')}`);
  return { dark, light: { ...dark, ...light } };
}
