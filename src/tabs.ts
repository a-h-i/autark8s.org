// Turns each server-rendered tab group into a tablist with one visible panel.
function enhance(group: HTMLElement): void {
  const list = group.querySelector<HTMLElement>(':scope > [role="tablist"]')!;
  const tabs = [...list.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
  const panels = tabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')!)!);

  const select = (index: number, focus = false) => {
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
      panels[i].hidden = i !== index;
    });
    if (focus) tabs[index].focus();
  };

  tabs.forEach((tab, i) => tab.addEventListener('click', () => select(i)));
  list.addEventListener('keydown', (event) => {
    const at = tabs.indexOf(document.activeElement as HTMLButtonElement);
    const next = {
      ArrowRight: (at + 1) % tabs.length,
      ArrowLeft: (at - 1 + tabs.length) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[event.key];
    if (at === -1 || next === undefined) return;
    event.preventDefault();
    select(next, true);
  });

  list.hidden = false;
  group.dataset.tabsReady = '';
  select(0);
}

document.querySelectorAll<HTMLElement>('[data-tabs]').forEach(enhance);
