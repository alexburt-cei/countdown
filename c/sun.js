// Luz de sol "bajo el agua" (decorativa): haces de luz suaves que se balancean y parpadean,
// más un brillo ondulante tipo cáusticas. Muy sutil. No hace nada hasta llamar a window.startSun().
window.startSun = function () {
  if (window.__sunStarted) return;
  window.__sunStarted = true;
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:5";
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const K = 0.5;                                   // se pinta a media resolución: son formas muy suaves
  const rand = (a, b) => a + Math.random() * (b - a);

  // Sprite de un haz: perfil suave a lo ancho y desvanecido a lo largo
  function beamSprite() {
    const L = 512, Wd = 64, c = document.createElement("canvas");
    c.width = L; c.height = Wd;
    const g = c.getContext("2d");
    const v = g.createLinearGradient(0, 0, 0, Wd);
    // Perfil casi gaussiano: bordes muy difuminados, sin canto
    for (let i = 0; i <= 16; i++) { const o = i / 16, a = Math.pow(Math.sin(o * Math.PI), 2.4); v.addColorStop(o, "rgba(255,244,205," + a.toFixed(3) + ")"); }
    g.fillStyle = v; g.fillRect(0, 0, L, Wd);
    g.globalCompositeOperation = "destination-in";
    const h = g.createLinearGradient(0, 0, L, 0);
    h.addColorStop(0, "rgba(0,0,0,1)"); h.addColorStop(0.55, "rgba(0,0,0,.45)"); h.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = h; g.fillRect(0, 0, L, Wd);
    return c;
  }
  const beam = beamSprite();

  let W = 0, H = 0, beams = [], lines = [];
  function build() {
    W = innerWidth; H = innerHeight;
    canvas.width = Math.max(1, Math.round(W * K)); canvas.height = Math.max(1, Math.round(H * K));
    const n = Math.max(12, Math.min(24, Math.round(W / 62)));
    beams = Array.from({ length: n }, (_, i) => ({
      x: W * (0.05 + 1.05 * (i + rand(-0.4, 0.4)) / n),           // punto de entrada en el borde superior
      ang: (112 + rand(-12, 12)) * Math.PI / 180,                 // dirección general: abajo-izquierda
      w: rand(130, 360), a: rand(0.10, 0.19),
      sw: rand(0.18, 0.5), sa: rand(0.02, 0.05), sp: rand(0, 6.28),    // balanceo del ángulo
      dx: rand(10, 40), fd: rand(0.1, 0.3), pd: rand(0, 6.28),         // deriva lateral
      fw: rand(0.2, 0.6), pw: rand(0, 6.28),                           // respiración del ancho
      fa: rand(0.25, 0.8), pa: rand(0, 6.28),                          // parpadeo de la intensidad
    }));
    const m = Math.max(8, Math.min(16, Math.round(H / 60)));
    lines = Array.from({ length: m }, (_, j) => ({
      y0: (j + 0.5) / m * H, p1: rand(0, 6.28), p2: rand(0, 6.28),
      s1: rand(0.35, 0.7), s2: rand(0.5, 1.0), k1: rand(0.008, 0.014), k2: rand(0.02, 0.034),
      a1: rand(10, 22), a2: rand(5, 11),
    }));
  }
  addEventListener("resize", build);
  build();

  function frame(now) {
    const t = now / 1000;
    ctx.setTransform(K, 0, 0, K, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = "lighter";

    // Brillo suave en la esquina de la luz
    const g = ctx.createRadialGradient(W * 1.02, -H * 0.1, 0, W * 1.02, -H * 0.1, Math.max(W, H) * 0.55);
    g.addColorStop(0, "rgba(255,240,190,.30)"); g.addColorStop(1, "rgba(255,240,190,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    // Haces de luz
    const L = Math.hypot(W, H) * 1.15;
    for (const b of beams) {
      const ang = b.ang + Math.sin(t * b.sw + b.sp) * b.sa;
      const x = b.x + Math.sin(t * b.fd + b.pd) * b.dx;
      const w = b.w * (0.8 + 0.3 * Math.sin(t * b.fw + b.pw));
      ctx.save();
      ctx.translate(x, -H * 0.1); ctx.rotate(ang);
      ctx.globalAlpha = b.a * (0.55 + 0.45 * Math.sin(t * b.fa + b.pa));
      ctx.drawImage(beam, 0, -w / 2, L, w);
      ctx.restore();
    }

    // Cáusticas: líneas de luz onduladas que se deforman despacio (como el reflejo del fondo de una piscina)
    ctx.globalAlpha = 1;
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    for (const l of lines) {
      ctx.beginPath();
      for (let x = -20; x <= W + 20; x += 26) {
        const y = l.y0 + Math.sin(x * l.k1 + t * l.s1 + l.p1) * l.a1 + Math.sin(x * l.k2 - t * l.s2 + l.p2) * l.a2
                + Math.sin(x * 0.004 + t * 0.2 + l.p1) * 28;
        x === -20 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "rgba(255,248,215,.025)"; ctx.lineWidth = 12; ctx.stroke();
      ctx.strokeStyle = "rgba(255,250,225,.075)"; ctx.lineWidth = 1.7; ctx.stroke();
    }
    ctx.globalCompositeOperation = "source-over";
    if (!reduce) requestAnimationFrame(frame);
  }
  if (reduce) frame(performance.now()); else requestAnimationFrame(frame);
};
