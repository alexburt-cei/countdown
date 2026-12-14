// Formulario para crear cuentas atrás. Todo ocurre en el navegador: no hay servidor ni subida de archivos.
(function () {
  const $ = (id) => document.getElementById(id);
  const MAX_FILE = 15 * 1024 * 1024;          // 15 MB de imagen original
  const MAX_LINK_CHARS = 42000;               // tamaño objetivo de la imagen del enlace (caracteres base64)

  let img = { link: null, name: "" };               // link = imagen reducida que viaja dentro del enlace

  // ---------- Fecha: "2027-01-07T08:00" interpretada en hora de Madrid -> ISO con offset ----------
  function tzOffsetMin(utcMs) {
    const p = new Intl.DateTimeFormat("en-US", {
      timeZone: "Europe/Madrid", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit",
    }).formatToParts(new Date(utcMs)).reduce((a, x) => (a[x.type] = x.value, a), {});
    const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
    return Math.round((asUtc - utcMs) / 60000);
  }
  function madridISO(local) {                       // local = "YYYY-MM-DDTHH:mm"
    const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(local || "");
    if (!m) return null;
    const guess = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
    let off = tzOffsetMin(guess);
    let t = guess - off * 60000;
    const off2 = tzOffsetMin(t);
    if (off2 !== off) { off = off2; t = guess - off * 60000; }
    const sign = off < 0 ? "-" : "+", a = Math.abs(off);
    const hh = String(Math.floor(a / 60)).padStart(2, "0"), mm = String(a % 60).padStart(2, "0");
    return local + ":00" + sign + hh + ":" + mm;
  }

  // ---------- Codificación del enlace ----------
  function b64urlEncode(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = "";
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  const viewerURL = () => new URL("c/", location.href).href;

  // ---------- Imagen: redimensionar en el navegador ----------
  function loadImage(file) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file), im = new Image();
      im.onload = () => { URL.revokeObjectURL(url); res(im); };
      im.onerror = () => { URL.revokeObjectURL(url); rej(new Error("No se puede leer esa imagen.")); };
      im.src = url;
    });
  }
  function encode(im, maxSide, quality) {
    const k = Math.min(1, maxSide / Math.max(im.naturalWidth, im.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(im.naturalWidth * k));
    c.height = Math.max(1, Math.round(im.naturalHeight * k));
    const g = c.getContext("2d");
    g.fillStyle = "#0e2a35"; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(im, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", quality);
  }
  async function processFile(file) {
    if (!file || !/^image\//.test(file.type)) throw new Error("Elige un archivo de imagen.");
    if (file.size > MAX_FILE) throw new Error("La imagen pesa más de 15 MB.");
    const im = await loadImage(file);
    let link = null;
    for (const [side, q] of [[960, 0.6], [800, 0.55], [640, 0.5], [520, 0.45], [420, 0.4]]) {
      link = encode(im, side, q);
      if (link.length < MAX_LINK_CHARS) break;
    }
    return { link, name: file.name };
  }

  // ---------- UI de la imagen ----------
  function renderDrop() {
    const inner = $("dropInner");
    inner.textContent = "";
    if (img.link) {
      const el = document.createElement("img");
      el.src = img.link; el.alt = "Fondo elegido";
      const t = document.createElement("div");
      t.textContent = img.name || "Imagen elegida";
      inner.append(el, t);
    } else {
      inner.textContent = "Arrastra una imagen aquí o haz clic para elegirla";
    }
    $("quitar").hidden = !img.link;
  }
  async function setFile(file) {
    $("err").textContent = "";
    try { img = await processFile(file); } catch (e) { $("err").textContent = e.message; return; }
    renderDrop(); refreshPreview();
  }
  const drop = $("drop"), file = $("file");
  drop.addEventListener("click", () => file.click());
  drop.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); file.click(); } });
  file.addEventListener("change", () => file.files[0] && setFile(file.files[0]));
  ["dragenter", "dragover"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add("over"); }));
  ["dragleave", "drop"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove("over"); }));
  drop.addEventListener("drop", (e) => { const f = e.dataTransfer.files[0]; if (f) setFile(f); });
  $("quitar").addEventListener("click", () => { img = { link: null, name: "" }; file.value = ""; renderDrop(); refreshPreview(); });

  // ---------- Configuración ----------
  function readForm() {
    return { n: $("nombre").value.trim(), local: $("fecha").value, t: $("texto").value.trim(), navidad: $("navidad").checked };
  }
  function makeCfg(f, image) {
    const cfg = { n: f.n, d: madridISO(f.local), t: f.t };
    if (f.navidad === false) cfg.x = 1;            // x = sin aspecto navideño (ni nieve que cae ni acumulada)
    if (image) cfg.i = image;
    return cfg;
  }
  // Enlace: #<JSON en base64url>[.<imagen JPEG en base64url>]  (la imagen va aparte para no codificarla dos veces)
  function linkFor(cfg) {
    const { i, ...rest } = cfg;
    let h = b64urlEncode(JSON.stringify(rest));
    if (i) h += "." + i.split(",")[1].replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    return viewerURL() + "#" + h;
  }

  // ---------- Vista previa (iframe a 1280x720 escalado) ----------
  const prev = $("prev"), box = $("prevBox");
  function fit() { prev.style.transform = "scale(" + (box.clientWidth / 1280) + ")"; }
  new ResizeObserver(fit).observe(box); fit();
  let timer;
  let created = false;                    // la vista previa no se muestra hasta pulsar "Crear mi contador"
  function refreshPreview() {
    if (!created) return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      const f = readForm();
      let local = f.local;
      if (!madridISO(local)) {            // ejemplo mientras el formulario está vacío
        const d = new Date(Date.now() + 14 * 864e5);
        local = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0") + "T08:00";
      }
      const cfg = makeCfg({ n: f.n || "Tu nombre", local, t: f.t || "Aquí va tu texto", navidad: f.navidad }, img.link);
      prev.src = linkFor(cfg);
    }, 350);
  }
  ["nombre", "fecha", "texto"].forEach((id) => $(id).addEventListener("input", refreshPreview));
  $("navidad").addEventListener("change", refreshPreview);

  // ---------- Crear ----------
  $("form").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = readForm();
    $("err").textContent = "";
    if (!f.n) { $("err").textContent = "Escribe tu nombre."; $("nombre").focus(); return; }
    if (!madridISO(f.local)) { $("err").textContent = "Elige la fecha de regreso."; $("fecha").focus(); return; }
    if (Date.parse(madridISO(f.local)) <= Date.now()) { $("err").textContent = "La fecha tiene que ser futura."; $("fecha").focus(); return; }
    const url = linkFor(makeCfg(f, img.link));
    created = true;
    $("prevWrap").hidden = false;
    fit();
    prev.src = url;                       // primera vista previa inmediata; después se actualiza al editar
    $("enlace").value = url;
    $("abrir").href = url;
    $("enlaceInfo").textContent = img.link
      ? "El enlace incluye tu imagen (" + Math.round(url.length / 1000) + " mil caracteres); algún chat puede cortarlo."
      : "";
    $("out").hidden = false;
    $("out").scrollIntoView({ behavior: "smooth", block: "nearest" });
  });

  $("copiar").addEventListener("click", async () => {
    const el = $("enlace");
    try { await navigator.clipboard.writeText(el.value); }
    catch (e) { el.select(); document.execCommand("copy"); }
    // Feedback sin texto: el icono pasa a un check durante un momento
    $("icoCopiar").hidden = true; $("icoOk").hidden = false;
    $("copiar").title = "¡Copiado!";
    setTimeout(() => { $("icoCopiar").hidden = false; $("icoOk").hidden = true; $("copiar").title = "Copiar enlace"; }, 1800);
  });

  // El checkbox cambia de nombre según la época del año: del 1 de junio al 15 de septiembre es "Aspecto veraniego";
  // el resto del año, "Aspecto navideño". Desmarcado quita el efecto de temporada (nieve o rayos de sol).
  (function () {
    const hoy = new Date(), mm = hoy.getMonth() + 1, dd = hoy.getDate();
    const verano = (mm >= 6 && mm <= 8) || (mm === 9 && dd <= 15);
    $("aspectoTxt").textContent = verano ? "Aspecto veraniego" : "Aspecto navideño";
  })();

  renderDrop();
  refreshPreview();
})();
