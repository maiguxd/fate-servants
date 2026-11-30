// GitHub Pages no permite la cabecera anti-marcos: si otra web mete la página en un iframe, no se muestra.
if (window.top !== window.self) document.documentElement.hidden = true;
(() => {
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- Chispas: una ráfaga en un canvas, con líneas de velocidad opcionales ---- */
  function rafaga(lienzo, ox, oy, { n = 90, fuerza = 15, lineas = 0 } = {}) {
    const ctx = lienzo.getContext('2d');
    const r = lienzo.getBoundingClientRect();
    const dpr = Math.min(2, devicePixelRatio || 1);
    lienzo.width = r.width * dpr; lienzo.height = r.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    let chispas = Array.from({ length: n }, () => {
      const a = Math.random() * Math.PI * 2;
      const v = 3 + Math.random() * fuerza;
      return { x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2.5, vida: 1, largo: 10 + Math.random() * 26, ancho: 1.5 + Math.random() * 2.5 };
    });
    const rayos = Array.from({ length: lineas }, () => ({ a: Math.random() * Math.PI * 2, d: 60 + Math.random() * 80, l: 120 + Math.random() * 260 }));
    let marco = 0;
    (function animar() {
      ctx.clearRect(0, 0, r.width, r.height);
      // Líneas de velocidad: solo los primeros fotogramas, como en el anime.
      if (marco < 7) {
        ctx.strokeStyle = `rgba(238, 241, 251, ${0.8 - marco * 0.11})`;
        ctx.lineWidth = 2;
        for (const y of rayos) {
          ctx.beginPath();
          ctx.moveTo(ox + Math.cos(y.a) * y.d, oy + Math.sin(y.a) * y.d);
          ctx.lineTo(ox + Math.cos(y.a) * (y.d + y.l), oy + Math.sin(y.a) * (y.d + y.l));
          ctx.stroke();
        }
      }
      // Núcleo de luz en el punto de contacto.
      if (marco < 10) {
        const g = ctx.createRadialGradient(ox, oy, 0, ox, oy, 70);
        g.addColorStop(0, `rgba(255, 246, 220, ${1 - marco / 10})`);
        g.addColorStop(1, 'rgba(229, 50, 43, 0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(ox, oy, 70, 0, Math.PI * 2); ctx.fill();
      }
      chispas = chispas.filter((c) => c.vida > 0);
      for (const c of chispas) {
        c.x += c.vx; c.y += c.vy; c.vy += 0.38; c.vx *= 0.96; c.vida -= 0.017;
        const m = Math.hypot(c.vx, c.vy) || 1;
        ctx.strokeStyle = c.vida > 0.55 ? `rgba(255, 240, 200, ${c.vida})` : `rgba(229, 50, 43, ${c.vida * 1.4})`;
        ctx.lineWidth = c.ancho;
        ctx.beginPath();
        ctx.moveTo(c.x, c.y);
        ctx.lineTo(c.x - (c.vx / m) * c.largo, c.y - (c.vy / m) * c.largo);
        ctx.stroke();
      }
      marco++;
      if (chispas.length) requestAnimationFrame(animar);
      else ctx.clearRect(0, 0, r.width, r.height);
    })();
  }

  function reiniciarClase(el, clase) {
    el.classList.remove(clase);
    void el.offsetWidth;
    el.classList.add(clase);
  }

  /* ---- El golpe: el scroll recorre el tajo fotograma a fotograma ---- */
  const golpe = document.querySelector('.golpe');
  const fases = [...golpe.querySelectorAll('.fase')];
  const fila = golpe.querySelector('.ticks__fila');
  const lienzo = golpe.querySelector('.golpe__chispas');

  // Tajo horizontal de Saber: 8 ticks de preparación, 1 de impacto, 10 de recuperación.
  const tipos = [...Array(8).fill('prep'), 'imp', ...Array(10).fill('rec')];
  const celdas = tipos.map((t) => { const i = document.createElement('i'); i.className = t; fila.append(i); return i; });

  // Tramos del scroll (0..1): guardia, preparación, impacto (se congela), recuperación.
  const tramos = [0, 0.16, 0.42, 0.64];
  let faseActual = -1;

  function progreso() {
    const r = golpe.getBoundingClientRect();
    const recorrido = golpe.offsetHeight - innerHeight;
    return Math.min(1, Math.max(0, -r.top / recorrido));
  }

  function tickDe(p) {
    if (p < tramos[1]) return -1;
    if (p < tramos[2]) return Math.floor(((p - tramos[1]) / (tramos[2] - tramos[1])) * 8);
    if (p < tramos[3]) return 8;
    return Math.min(18, 9 + Math.floor(((p - tramos[3]) / (1 - tramos[3])) * 10));
  }

  function pintar() {
    const p = progreso();
    let f = 0;
    for (let i = 0; i < tramos.length; i++) if (p >= tramos[i]) f = i;
    if (f !== faseActual) {
      fases.forEach((el, i) => el.classList.toggle('activa', i === f));
      if (f === 2 && faseActual === 1) impacto();
      faseActual = f;
    }
    const t = tickDe(p);
    celdas.forEach((c, i) => c.classList.toggle('on', i <= t));
  }

  function impacto() {
    if (quieto) return;
    reiniciarClase(golpe, 'golpeado');
    // Punta de la espada en el fotograma de impacto: borde izquierdo de la imagen, a media altura.
    const r = lienzo.getBoundingClientRect();
    const img = fases[2].querySelector('img').getBoundingClientRect();
    rafaga(lienzo, img.left - r.left + img.width * 0.14, img.top - r.top + img.height * 0.56, { n: 110, fuerza: 17, lineas: 26 });
  }

  let pendiente = false;
  addEventListener('scroll', () => {
    if (pendiente) return;
    pendiente = true;
    requestAnimationFrame(() => { pendiente = false; pintar(); });
  }, { passive: true });
  addEventListener('resize', pintar);
  pintar();

  /* ---- Ventana de choque ---- */
  const ventana = document.querySelector('.ventana');
  const rango = document.getElementById('dif');
  const salida = document.getElementById('dif-salida');
  const titulo = ventana.querySelector('[data-res="titulo"]');
  const texto = ventana.querySelector('[data-res="texto"]');
  const lienzoChoque = ventana.querySelector('.ventana__chispas');
  let espera = 0;
  let eraChoque = true;

  function chocar() {
    if (quieto) return;
    reiniciarClase(ventana, 'chocando');
    const v = ventana.getBoundingClientRect();
    const a = ventana.querySelector('.marca-impacto--a').getBoundingClientRect();
    const b = ventana.querySelector('.marca-impacto--b').getBoundingClientRect();
    rafaga(lienzoChoque, (a.left + b.left) / 2 - v.left, (a.bottom + b.top) / 2 - v.top, { n: 70, fuerza: 12, lineas: 14 });
  }

  function ventanaChoque(e) {
    const d = Number(rango.value);
    ventana.style.setProperty('--dif', d);
    const seg = (d / 20).toLocaleString('es', { maximumFractionDigits: 2 });
    salida.textContent = `${d} ${d === 1 ? 'tick' : 'ticks'} (${seg} s)`;
    const choque = d <= 6;
    if (choque) {
      ventana.removeAttribute('data-golpe');
      titulo.textContent = 'Choque';
      texto.textContent = 'Nadie recibe daño. Forcejeo de 2 segundos y gana el más fuerte; Saber y Lancer empatan a 8, así que se decide al azar. El que pierde recibe 3 de daño y queda aturdido 1 segundo.';
    } else {
      ventana.setAttribute('data-golpe', '');
      titulo.textContent = 'Golpe limpio';
      texto.textContent = 'Los impactos caen demasiado separados para cruzarse. El que llega primero hace su daño completo.';
    }
    // Las armas chocan al soltar el control dentro de la ventana, o al entrar en ella.
    if (e && choque) {
      clearTimeout(espera);
      espera = setTimeout(chocar, eraChoque ? 260 : 60);
    }
    eraChoque = choque;
  }
  rango.addEventListener('input', ventanaChoque);
  ventanaChoque();

  // La primera vez que el panel entra en pantalla, las armas chocan solas.
  new IntersectionObserver((entradas, obs) => {
    if (entradas[0].isIntersecting && Number(rango.value) <= 6) { setTimeout(chocar, 350); obs.disconnect(); }
  }, { threshold: 0.6 }).observe(ventana);
})();
