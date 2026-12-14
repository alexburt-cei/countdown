// Visor genérico de cuenta atrás.
// La configuración llega en el hash de la URL (base64url de un JSON) o en window.COUNTDOWN_CFG
// (archivo .html descargado). Campos: n = nombre, d = fecha ISO con offset, t = texto inferior, i = imagen (data URL).
(function () {
  const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  const $ = (id) => document.getElementById(id);
  const pad = (n) => String(n).padStart(2, "0");

  function b64urlDecode(s) {
    s = s.replace(/-/g, "+").replace(/_/g, "/");
    while (s.length % 4) s += "=";
    const bin = atob(s);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }

  function loadCfg() {
    if (window.COUNTDOWN_CFG) return window.COUNTDOWN_CFG;
    // Formato: #<JSON base64url>[.<imagen JPEG base64url>]
    const h = location.hash.slice(1);
    if (!h) return null;
    const dot = h.indexOf(".");
    try {
      const cfg = JSON.parse(b64urlDecode(dot < 0 ? h : h.slice(0, dot)));
      if (dot >= 0) {
        let raw = h.slice(dot + 1).replace(/-/g, "+").replace(/_/g, "/");
        while (raw.length % 4) raw += "=";
        cfg.i = "data:image/jpeg;base64," + raw;
      }
      return cfg;
    } catch (e) { return null; }
  }

  function fail() {
    $("error").hidden = false;
  }

  const cfg = loadCfg();
  const okDate = cfg && typeof cfg.d === "string" &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?([+-]\d{2}:\d{2}|Z)$/.test(cfg.d) && !isNaN(Date.parse(cfg.d));
  if (!okDate) { fail(); return; }

  // Textos (siempre con textContent: nada de HTML del usuario)
  const name = String(cfg.n || "").slice(0, 40).trim();
  document.title = name ? "Vacaciones " + name : "Cuenta atrás";
  const mes = parseInt(cfg.d.slice(5, 7), 10), dia = parseInt(cfg.d.slice(8, 10), 10);
  $("msgmain").textContent = "Vuelvo el " + dia + " de " + MESES[mes - 1];
  const sub = String(cfg.t || "").slice(0, 120).trim();
  $("sub").textContent = sub;
  $("sub").hidden = !sub;
  $("msg").hidden = false;

  // Fondo propio (solo data URLs de imagen)
  if (typeof cfg.i === "string" && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(cfg.i)) {
    document.body.style.backgroundImage = 'linear-gradient(rgba(0,0,0,.28), rgba(0,0,0,.28)), url("' + cfg.i + '")';
    document.body.style.backgroundPosition = "center";
  }

  // Aspecto de temporada (según la fecha de quien mira el contador), salvo que se haya desmarcado el checkbox (cfg.x):
  //  - Navidad, del 1 de diciembre al 15 de enero: nieve que cae + nieve acumulada en las tarjetas
  //  - Verano, del 1 de junio al 15 de septiembre: rayos de sol + brillo cálido en las tarjetas
  const hoy = new Date(), mm = hoy.getMonth() + 1, dd = hoy.getDate();
  const esNavidad = mm === 12 || (mm === 1 && dd <= 15);
  const esVerano = (mm >= 6 && mm <= 8) || (mm === 9 && dd <= 15);
  if (!cfg.x && esNavidad) {
    document.body.classList.add("navidad");
    if (window.startSnow) window.startSnow();
  } else if (!cfg.x && esVerano) {
    document.body.classList.add("verano");
    const sol = document.createElement("div");
    sol.className = "sol";
    sol.setAttribute("aria-hidden", "true");
    sol.innerHTML = '<i class="rays"></i><i class="glow"></i>';
    document.body.appendChild(sol);
  }

  // Cuenta atrás
  const TARGET = Date.parse(cfg.d);
  $("timer").hidden = false;
  let timer;
  function tick() {
    const diff = TARGET - Date.now();
    if (diff <= 0) {
      $("timer").hidden = true;
      $("done").hidden = false;
      clearInterval(timer);
      return;
    }
    const s = Math.floor(diff / 1000);
    $("d").textContent = Math.floor(s / 86400);
    $("h").textContent = pad(Math.floor((s % 86400) / 3600));
    $("m").textContent = pad(Math.floor((s % 3600) / 60));
    $("s").textContent = pad(s % 60);
  }
  timer = setInterval(tick, 1000);
  tick();

  // Si cambia el hash (p. ej. la vista previa del formulario), se recarga con la nueva configuración
  if (!window.COUNTDOWN_CFG) addEventListener("hashchange", () => location.reload());
})();
