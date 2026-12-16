/* Runs in <head> before first paint, so a saved dark theme never flashes light. */
export const themeBootScript =
  "try{if(localStorage.getItem('reflex-theme')==='dark')document.documentElement.dataset.theme='dark'}catch{}";
