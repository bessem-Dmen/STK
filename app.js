// API prévue pour remplacer progressivement le stockage navigateur.
// Cette couche sera utilisée avec PostgreSQL dans la prochaine étape.

window.STK_CONFIG = Object.freeze({
  storageKey: "stk_optiprod_data_v1",
  apiBaseUrl: "",
  offlineMode: true
});

window.addEventListener("DOMContentLoaded", () => {
  if (!("serviceWorker" in navigator)) return;

  navigator.serviceWorker.register("./service-worker.js").catch(error => {
    console.warn("Enregistrement du service worker impossible:", error);
  });
});
