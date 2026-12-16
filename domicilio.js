// Simulador del retiro y entrega a domicilio. Para cambiar la regla, basta con editar estos números.
const TARIFA = {
  base: 4000,       // valor mínimo, hasta kmBase
  kmBase: 3,
  porKm: 1000,      // por cada km después de kmBase
  kmMax: 12,        // más lejos se conversa
  factorCalle: 1.35 // de línea recta a distancia por calle, medido con rutas reales
};
const ORIGEN = { lat: -33.5110, lon: -70.7343 }; // punto de referencia del sector, en una esquina
const ZONA = '-71.1,-33.8,-70.4,-33.2'; // Santiago y alrededores

function kmPorCalle(lat, lon) {
  const r = Math.PI / 180;
  const h = Math.sin((lat - ORIGEN.lat) * r / 2) ** 2
    + Math.cos(ORIGEN.lat * r) * Math.cos(lat * r) * Math.sin((lon - ORIGEN.lon) * r / 2) ** 2;
  return Math.round(12742 * Math.asin(Math.sqrt(h)) * TARIFA.factorCalle);
}

// null: queda fuera del radio y se conversa
function valorDomicilio(km) {
  if (km > TARIFA.kmMax) return null;
  return TARIFA.base + Math.max(0, km - TARIFA.kmBase) * TARIFA.porKm;
}

const pesos = n => '$' + String(n).replace(/\B(?=(\d{3})+$)/g, '.');

// El buscador no entiende departamentos ni casas interiores, y para la distancia no hacen falta.
const limpiar = t => t
  .replace(/[,\s]*\b(depto|dpto|departamento|casa|block|torre|piso|oficina)\b\.?\s*(?:n[°º]\s*)?(?:\d+[\w-]*|[a-z]-?\d*\b)/gi,
    (trozo, _, desde, todo) => /\d/.test(todo.slice(0, desde)) ? '' : trozo) // «La Torre 55» es una calle
  .replace(/\bn[°º]\s*|#/gi, ' ').replace(/\s+/g, ' ').trim();

async function buscarDireccion(texto) {
  const q = new URLSearchParams({ q: limpiar(texto), limit: 5, lat: ORIGEN.lat, lon: ORIGEN.lon, bbox: ZONA });
  const r = await fetch('https://photon.komoot.io/api/?' + q, { signal: AbortSignal.timeout(12000), referrerPolicy: 'origin' });
  if (!r.ok) throw new Error('buscador ' + r.status);
  const vistos = new Set(), lugares = [];
  for (const { geometry, properties: p } of (await r.json()).features) {
    const calle = p.housenumber && p.street ? `${p.street} ${p.housenumber}` : (p.name || p.street || '');
    const comuna = [...new Set([p.district, p.city === 'Santiago' && p.district ? '' : p.city])].filter(Boolean).join(', ');
    const nombre = [calle.replace(/\s*\/\s*esq\.\s*/i, ' con '), comuna !== calle && comuna].filter(Boolean).join(', ');
    if (!calle || vistos.has(nombre)) continue;
    vistos.add(nombre);
    const [lon, lat] = geometry.coordinates;
    lugares.push({ nombre, barrio: p.locality || '', numero: p.housenumber, lat, lon });
  }
  return lugares;
}

function iniciarSimulador(enlazarWhatsapp) {
  const $ = id => document.getElementById(id);
  const form = $('simulador'), campo = $('direccion'), salida = $('resultado'), gps = $('gps');
  const nodo = (tag, texto, clase) => Object.assign(document.createElement(tag), { textContent: texto, className: clase || '' });
  const decir = texto => salida.replaceChildren(nodo('p', texto));
  let turno = 0; // una respuesta vieja no pisa a la nueva

  function mostrar(lugar, km) {
    const valor = valorDomicilio(km);
    const lejos = km < 1 ? 'A menos de 1 km' : `A unos ${km} km`;
    const partes = [nodo('p', lugar || 'Tu ubicación', 'lugar')];
    if (valor === null) {
      partes.push(nodo('strong', 'Conversémoslo'), nodo('p', `${lejos}. Queda lejos, así que lo vemos por WhatsApp antes de coordinar.`));
    } else {
      partes.push(nodo('strong', pesos(valor)), nodo('p', `${lejos}. Incluye pasarlo a buscar y llevártelo de vuelta.`));
    }
    const a = nodo('a', 'Coordinar por WhatsApp', 'wsp');
    a.dataset.msg = `Hola, quiero retiro y entrega a domicilio${lugar ? ' en ' + lugar : ''}. `
      + (valor === null ? `El simulador dice que estoy a unos ${km} km.` : `El simulador me dio ${pesos(valor)} aproximado.`);
    if (enlazarWhatsapp(a)) partes.push(a);
    salida.replaceChildren(...partes);
  }

  function elegir(lugares) {
    const lista = nodo('ul', '', 'lugares');
    for (const l of lugares) {
      const b = nodo('button', l.nombre);
      b.type = 'button';
      if (l.barrio) b.append(nodo('small', l.barrio));
      b.addEventListener('click', () => { mostrar(l.nombre, kmPorCalle(l.lat, l.lon)); salida.focus(); });
      const li = document.createElement('li');
      li.append(b); lista.append(li);
    }
    salida.replaceChildren(nodo('p', '¿Cuál te queda más cerca?', 'lugar'), lista);
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const texto = campo.value.trim();
    if (limpiar(texto).length < 4) { decir('Escribe tu calle, número y comuna.'); campo.focus(); return; }
    const mio = ++turno;
    decir('Buscando…');
    try {
      const lugares = await buscarDireccion(texto);
      if (mio !== turno) return;
      const numeros = limpiar(texto).match(/\d+/g) || [];
      if (!lugares.length) decir('No la encontré. Prueba con la esquina más cercana o el nombre de tu villa, y agrega la comuna.');
      else if (lugares.length === 1 && numeros.includes(lugares[0].numero)) mostrar(lugares[0].nombre, kmPorCalle(lugares[0].lat, lugares[0].lon));
      else elegir(lugares);
    } catch {
      if (mio === turno) decir('El buscador no responde. Prueba de nuevo en un rato o usa tu ubicación.');
    }
  });

  if (!navigator.geolocation) gps.hidden = true;
  gps.addEventListener('click', () => {
    const mio = ++turno;
    decir('Buscando tu ubicación…');
    navigator.geolocation.getCurrentPosition(
      p => { if (mio === turno) mostrar('', kmPorCalle(p.coords.latitude, p.coords.longitude)); },
      () => { if (mio === turno) decir('No pude ver tu ubicación. Escribe tu dirección y la calculo igual.'); },
      { timeout: 12000, maximumAge: 300000 });
  });
}
