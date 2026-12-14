// Nieve cayendo (decorativa) — canvas con profundidad: copos de distinto tamaño,
// velocidad, desenfoque y balanceo. No hace nada hasta que se llama a window.startSnow().
window.startSnow = function () {
  if (window.__snowStarted) return;
  window.__snowStarted = true;
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:5";
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Tres "sprites": nítido, medio y desenfocado (copos lejanos / medios / cercanos)
  function sprite(hard) {
    const s = 64, c = document.createElement("canvas");
    c.width = c.height = s;
    const g = c.getContext("2d");
    const grd = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    grd.addColorStop(0, "rgba(255,255,255,1)");
    grd.addColorStop(hard, "rgba(255,255,255,.95)");
    grd.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, s, s);
    return c;
  }
  const sprites = [sprite(0.55), sprite(0.3), sprite(0.05)];

  let W = 0, H = 0, dpr = 1, flakes = [];
  const rand = (a, b) => a + Math.random() * (b - a);

  function make(initial) {
    const z = Math.pow(Math.random(), 1.7);          // 0 = lejos (muchos), 1 = cerca (pocos)
    return {
      z,
      x: rand(-40, W + 40),
      y: initial ? rand(-H * 0.1, H) : -rand(10, H * 0.35),  // reaparecen escalonados
      size: 1.6 + z * z * 11,
      vy: (22 + z * 95) * rand(0.75, 1.3),
      amp: rand(6, 34) * (0.5 + z),
      freq: rand(0.35, 1.2),
      phase: rand(0, Math.PI * 2),
      alpha: 0.62 + z * 0.38 * rand(0.8, 1),
      spr: z < 0.4 ? 0 : z < 0.8 ? 1 : 2,
      stretch: 1 + z * 0.25 * Math.random(),
    };
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.max(130, Math.min(320, Math.round((W * H) / 4500)));
    flakes = Array.from({ length: n }, () => make(true));
  }
  addEventListener("resize", resize);
  resize();

  let last = performance.now(), t = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now; t += dt;
    ctx.clearRect(0, 0, W, H);
    const wind = Math.sin(t * 0.17) * 14 + Math.sin(t * 0.53) * 6;
    for (const f of flakes) {
      f.y += f.vy * dt;
      f.x += (wind * (0.4 + f.z)) * dt;
      const sx = f.x + Math.sin(t * f.freq + f.phase) * f.amp;
      if (f.y - f.size > H || sx < -80 || sx > W + 80) {
        Object.assign(f, make(false));
        continue;
      }
      ctx.globalAlpha = f.alpha;
      const w = f.size * 2, h = w * f.stretch;
      ctx.drawImage(sprites[f.spr], sx - w / 2, f.y - h / 2, w, h);
    }
    ctx.globalAlpha = 1;
    if (!reduce) requestAnimationFrame(frame);
  }
  if (reduce) frame(performance.now() + 16); else requestAnimationFrame(frame);
};
