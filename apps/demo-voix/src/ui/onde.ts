/** Scrolling waveform drawn from the real level of the playing recording. */
export function animerOnde(canvas: HTMLCanvasElement, niveau: () => number, couleur = '#2e7d5b'): () => void {
  const ctx = canvas.getContext('2d');
  if (ctx === null) return () => {};
  const barres = 48;
  const historique: number[] = Array.from({ length: barres }, () => 0);
  let actif = true;
  let image = 0;

  const dessiner = () => {
    if (!actif) return;
    const ratio = window.devicePixelRatio || 1;
    const largeur = canvas.clientWidth;
    const hauteur = canvas.clientHeight;
    if (canvas.width !== Math.round(largeur * ratio)) canvas.width = Math.round(largeur * ratio);
    if (canvas.height !== Math.round(hauteur * ratio)) canvas.height = Math.round(hauteur * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, largeur, hauteur);

    image += 1;
    if (image % 2 === 0) {
      historique.shift();
      historique.push(niveau());
    }
    const pas = largeur / barres;
    ctx.fillStyle = couleur;
    historique.forEach((v, i) => {
      const h = Math.max(3, v * hauteur * 0.95);
      const x = i * pas + pas * 0.2;
      const w = Math.max(2, pas * 0.6);
      ctx.globalAlpha = 0.35 + 0.65 * (i / barres);
      ctx.beginPath();
      ctx.roundRect(x, (hauteur - h) / 2, w, h, w / 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    requestAnimationFrame(dessiner);
  };
  requestAnimationFrame(dessiner);
  return () => {
    actif = false;
  };
}

/** Static, deterministic waveform for a voice-note bubble (seeded by its id). */
export function ondeFixe(graine: string, barres = 28): string {
  let h = 0;
  for (const c of graine) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const valeurs = Array.from({ length: barres }, (_, i) => {
    h = (h * 1103515245 + 12345) >>> 0;
    const enveloppe = Math.sin((Math.PI * (i + 1)) / (barres + 1));
    return Math.round(20 + 80 * enveloppe * ((h % 1000) / 1000));
  });
  return `<span class="onde-fixe" aria-hidden="true">${valeurs.map((v) => `<i style="height:${v}%"></i>`).join('')}</span>`;
}
