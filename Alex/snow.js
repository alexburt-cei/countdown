// Nieve cayendo (decorativa)
const snow = document.createElement("div");
snow.className = "snow";
snow.setAttribute("aria-hidden", "true");
for (let i = 0; i < 90; i++) {
  const f = document.createElement("i");
  f.className = "flake";
  const size = 3 + Math.random() * 7;
  const dur = 8 + Math.random() * 10;
  f.style.cssText = `left:${Math.random() * 100}vw;width:${size}px;height:${size}px;` +
    `--dx:${(Math.random() * 120 - 60).toFixed(0)}px;animation-duration:${dur}s;` +
    `animation-delay:-${(Math.random() * dur).toFixed(1)}s;opacity:${(0.55 + Math.random() * 0.45).toFixed(2)}`;
  snow.appendChild(f);
}
document.body.appendChild(snow);
