import { themes } from "@mcoc/ui/themes";

export const THEME_STORAGE_KEY = "mcoc-theme";

const ids = JSON.stringify(themes.map((theme) => theme.id));

/**
 * Runs before the first paint: applies the stored theme so the page never flashes
 * the default one. Unknown or missing values keep the default from the markup.
 */
export const themeScript = `(function(){try{var t=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});if(${ids}.indexOf(t)>-1)document.documentElement.dataset.theme=t}catch(e){}})();`;
