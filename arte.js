// Dibujo del notebook abierto: arte(true) sucio y caliente, arte(false) limpio y fresco.
const arte = (() => {
  let s = 11;
  const azar = () => (s = s * 16807 % 2147483647) / 2147483647;
  const rep = (n, f) => Array.from({length: n}, (_, i) => f(i)).join('');

  const ventilador = (x, y, c) => `<circle cx="${x}" cy="${y + 6}" r="112" fill="${c.sombra}"/><circle cx="${x}" cy="${y}" r="108" fill="${c.marco}"/>
    <circle cx="${x}" cy="${y}" r="97" fill="${c.hueco}"/><g class="giro" style="transform-origin:${x}px ${y}px">
    ${rep(15, i => `<path d="M${x} ${y - 30}c26 -10 38 -34 26 -62l-19 -3c10 26 2 46 -18 58z" transform="rotate(${i * 24} ${x} ${y})" fill="${i % 2 ? c.aspa : c.aspa2}"/>`)}</g>
    <circle cx="${x}" cy="${y}" r="37" fill="${c.marco}"/><circle cx="${x}" cy="${y}" r="25" fill="${c.caja}"/>`;

  const aletas = (x, c) => `<rect x="${x}" y="46" width="216" height="60" rx="3" fill="${c.hueco}"/>${rep(18, i => `<rect x="${x + 5 + i * 12}" y="49" width="5" height="54" fill="${c.aspa}"/>`)}`;

  const polvo = (x, y, rx, ry, n, r) => rep(n, () => {
    const a = azar() * 6.283, d = Math.sqrt(azar()), px = (x + Math.cos(a) * d * rx).toFixed(0), py = (y + Math.sin(a) * d * ry).toFixed(0), t = r * (.35 + azar());
    const f = ['#cdbfb0', '#a89889', '#85766a', '#e2d7ca'][azar() * 4 | 0];
    const v = () => (azar() * t * 3 - t * 1.5).toFixed(0);
    return `<circle cx="${px}" cy="${py}" r="${t.toFixed(0)}" fill="${f}" opacity="${(.3 + azar() * .45).toFixed(2)}"/><path d="M${px} ${py}q${v()} ${v()} ${v()} ${v()}" stroke="${f}" stroke-width="2" fill="none"/>`;
  });

  const equipo = c => `<rect x="70" y="34" width="880" height="900" rx="34" fill="${c.sombra}" opacity=".55"/>
    <rect x="56" y="18" width="888" height="900" rx="34" fill="${c.caja}"/><rect x="78" y="38" width="844" height="900" rx="18" fill="${c.placa}"/>
    ${aletas(120, c)}${aletas(664, c)}${ventilador(236, 226, c)}${ventilador(764, 226, c)}
    <g fill="none" stroke-linecap="round">${[[62, 168], [89, 206]].map(([y, z]) => `
      <path d="M130 ${y}H340C410 ${y} 400 ${z} 470 ${z}H530C600 ${z} 590 ${y} 660 ${y}H870" stroke="${c.tubo}" stroke-width="19"/>
      <path d="M130 ${y - 5}H340C414 ${y - 5} 404 ${z - 5} 470 ${z - 5}H530C596 ${z - 5} 586 ${y - 5} 660 ${y - 5}H870" stroke="${c.brillo}" stroke-width="4"/>`).join('')}</g>
    <rect x="426" y="128" width="148" height="132" rx="10" fill="${c.sombra}"/><rect x="426" y="120" width="148" height="132" rx="10" fill="${c.chip}"/>
    ${[[442, 136], [558, 136], [442, 236], [558, 236]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="${c.placa}"/>`).join('')}
    <rect x="384" y="290" width="232" height="44" rx="5" fill="${c.hueco}"/>${rep(6, i => `<rect x="${396 + i * 36}" y="299" width="27" height="26" fill="${c.marco}"/>`)}
    <rect x="110" y="366" width="780" height="400" rx="12" fill="${c.bateria}"/>`;

  const sucio = {caja: '#f2a071', placa: '#6e1a0a', hueco: '#3d0d05', marco: '#a83a18', aspa: '#e0682f', aspa2: '#c04f1f', sombra: '#3a0c05', tubo: '#ff7a1f', brillo: '#ffd08a', chip: '#ffe27a', bateria: '#8d2a10'};
  const limpio = {caja: '#f2fafd', placa: '#0e4a6b', hueco: '#06283c', marco: '#1b6f9a', aspa: '#a9e2f8', aspa2: '#74c5e8', sombra: '#04202f', tubo: '#e39a5c', brillo: '#ffe3c4', chip: '#e4f3fa', bateria: '#176288'};

  const calor = `<g fill="none" stroke="#ffc46b" stroke-linecap="round" stroke-width="11">${[160, 236, 312, 688, 764, 840].map(x => `<path d="M${x} 0c-18 -12 18 -22 0 -34s16 -18 2 -24"/>`).join('')}</g>`;
  const frio = `<g fill="none" stroke="#fff" stroke-linecap="round" stroke-width="5">${[[160, -28, .9], [236, -24, 1.2], [318, -30, 1], [688, -28, 1], [764, -24, 1.2], [846, -30, .9]].map(([x, y, k]) =>
    `<g transform="translate(${x} ${y}) scale(${k})">${rep(6, i => `<path transform="rotate(${i * 60})" d="M0 0V-21M-7 -19L0 -12L7 -19"/>`)}</g>`).join('')}</g>`;

  return malo => {
    s = 11;
    return `<svg viewBox="0 -70 1000 440" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
    ${malo ? `<radialGradient id="g"><stop stop-color="#ffb02e" stop-opacity=".85"/><stop offset="1" stop-color="#ff5a1f" stop-opacity="0"/></radialGradient>` : ''}
    <rect x="-1500" y="-200" width="4000" height="1400" fill="${malo ? '#f0522a' : '#49b9e3'}"/>${malo ? calor : frio}${equipo(malo ? sucio : limpio)}
    ${malo ? `<circle cx="500" cy="186" r="200" fill="url(#g)"/>${polvo(228, 78, 118, 30, 110, 15)}${polvo(214, 250, 92, 82, 95, 17)}${polvo(330, 330, 60, 24, 26, 13)}${polvo(772, 78, 118, 30, 110, 15)}${polvo(786, 244, 92, 84, 95, 17)}${polvo(660, 340, 60, 24, 26, 13)}` : ''}</svg>`;
  };
})();
