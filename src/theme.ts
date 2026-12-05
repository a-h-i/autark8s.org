export const THEME_KEY = 'autark8s-theme';

// Runs inline before first paint: a stored choice wins, otherwise dark.
export const themeScript =
  `(()=>{let t;try{t=localStorage.getItem('${THEME_KEY}')}catch{}` +
  `if(t!=='light'&&t!=='dark')t='dark';document.documentElement.dataset.theme=t;})();`;
