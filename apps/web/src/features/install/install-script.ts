/** `window` property holding the browser's install prompt, and the event telling it changed. */
export const INSTALL_PROMPT_KEY = "__mcocInstallPrompt";
export const INSTALL_CHANGE_EVENT = "mcoc-install-change";
export const INSTALLED_STORAGE_KEY = "mcoc-installed";
export const ASKED_STORAGE_KEY = "mcoc-install-asked";

/**
 * Runs before hydration: the browser may offer the install before React listens. An offer also
 * means the app is not installed (any more).
 */
export const installScript = `(function(){
function changed(){window.dispatchEvent(new Event("${INSTALL_CHANGE_EVENT}"))}
window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.${INSTALL_PROMPT_KEY}=e;try{localStorage.removeItem("${INSTALLED_STORAGE_KEY}")}catch(_){}changed()});
window.addEventListener("appinstalled",function(){window.${INSTALL_PROMPT_KEY}=null;try{localStorage.setItem("${INSTALLED_STORAGE_KEY}","1")}catch(_){}changed()});
})();`;
