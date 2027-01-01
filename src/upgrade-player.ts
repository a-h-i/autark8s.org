import type { Player } from 'asciinema-player';

async function loadPlayer() {
  const [{ create }, { default: css }] = await Promise.all([
    import('asciinema-player'),
    import('asciinema-player/dist/bundle/asciinema-player.css?inline'),
  ]);
  const style = document.createElement('style');
  style.textContent = css;
  document.head.append(style);
  return create;
}

// The player reads the theme's colours once, so a theme switch opens it again at the same second.
function open(create: Awaited<ReturnType<typeof loadPlayer>>, screen: HTMLElement): void {
  let player: Player;
  let playing = true;

  const mount = (startAt: number) => {
    screen.replaceChildren();
    player = create(screen.dataset.cast!, screen, {
      autoPlay: playing,
      startAt,
      poster: `npt:${startAt}`,
      fit: 'width',
      theme: 'autark8s',
      terminalFontFamily: getComputedStyle(screen).fontFamily,
      terminalLineHeight: 1.4,
    });
    player.addEventListener('playing', () => (playing = true));
    player.addEventListener('pause', () => (playing = false));
    player.addEventListener('ended', () => (playing = false));
  };

  mount(0);
  screen.querySelector<HTMLElement>('.ap-wrapper')?.focus();
  new MutationObserver(() => {
    const at = player.getCurrentTime();
    player.dispose();
    mount(at);
  }).observe(document.documentElement, { attributeFilter: ['data-theme'] });
}

export function playOnClick(screen: HTMLElement): void {
  const button = screen.querySelector('button')!;
  button.hidden = false;
  button.addEventListener('click', () => {
    button.disabled = true;
    loadPlayer().then(
      (create) => open(create, screen),
      () => (button.disabled = false),
    );
  });
}
