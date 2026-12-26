// Arranque: se carga el último, cuando ya están todos los apartados
init();
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js");
