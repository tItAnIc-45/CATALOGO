import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

// Comprobación local: no abre los destinos externos del catálogo.
//
// Se valida por INVARIANTES, no por valores fijos. La idea es que este archivo
// siga siendo verde con 9 plantillas y con 50: si alguien agrega una nueva y
// está bien hecha, el test no se pone rojo. Sólo se pone rojo cuando algo
// rompe una regla (id repetido, captura que no existe en disco, botones
// activos sin destino, textos faltantes...).
//
//   npm test
const server = await createServer({
  server: { middlewareMode: true },
  optimizeDeps: { noDiscovery: true, include: [] },
});

try {
  const { PLANTILLAS, CATEGORIAS, TIPOS_PAGINA, ESTILOS } = await server.ssrLoadModule('/src/data/plantillas.js');
  const { TEXTOS, IDIOMAS } = await server.ssrLoadModule('/src/i18n/textos.js');
  const { Preferencias } = await server.ssrLoadModule('/src/i18n/Preferencias.jsx');
  const { default: Tarjeta } = await server.ssrLoadModule('/src/components/TarjetaPlantilla/TarjetaPlantilla.jsx');
  const { default: Filtros } = await server.ssrLoadModule('/src/components/Filtros/Filtros.jsx');
  const { default: VistaPrevia } = await server.ssrLoadModule('/src/components/VistaPrevia/VistaPrevia.jsx');

  const render = (componente, props) => renderToStaticMarkup(
    React.createElement(Preferencias, null, React.createElement(componente, props)),
  );
  const NIVELES = [1, 2, 3];

  // ────────────────────────────────────────────────────────────────────────
  // 1. Reglas sobre los datos de src/data/plantillas.js
  // ────────────────────────────────────────────────────────────────────────
  assert.ok(PLANTILLAS.length > 0, 'el catálogo no puede quedar vacío');
  assert.ok(CATEGORIAS.length > 0, 'debe haber al menos una categoría');

  const ids = new Set();
  for (const p of PLANTILLAS) {
    assert.ok(!ids.has(p.id), `${p.id}: el id está repetido`);
    ids.add(p.id);

    assert.ok(CATEGORIAS.includes(p.categoria), `${p.id}: categoría «${p.categoria}» fuera de CATEGORIAS`);
    assert.ok(p.nivel === null || NIVELES.includes(p.nivel), `${p.id}: nivel inválido`);
    assert.ok(p.nombre?.trim(), `${p.id}: falta el nombre`);
    assert.ok(p.descripcion?.trim(), `${p.id}: falta la descripción`);

    // Destino: si no está publicado no puede existir captura suelta.
    if (!p.url) {
      assert.equal(p.preview, null, `${p.id}: pendiente de publicar, no debe tener captura`);
    } else {
      assert.match(p.url, /^https?:\/\//, `${p.id}: la url debe ser absoluta`);
      assert.equal(p.url.trim(), p.url, `${p.id}: la url tiene espacios sobrantes`);
    }

    // Toda captura declarada debe existir de verdad en public/.
    if (p.preview) {
      const relativa = p.preview.replace(/^\.?\//, '');
      const ruta = path.join('public', relativa);
      assert.ok(existsSync(ruta), `${p.id}: falta el archivo public/${relativa}`);
    }
  }

  // Cada categoría declarada se usa al menos una vez.
  for (const cat of CATEGORIAS) {
    assert.ok(PLANTILLAS.some((p) => p.categoria === cat), `la categoría «${cat}» no tiene plantillas`);
  }

  // Los niveles van de menor a mayor dentro de cada categoría.
  for (const cat of CATEGORIAS) {
    const niveles = PLANTILLAS.filter((p) => p.categoria === cat && p.nivel !== null).map((p) => p.nivel);
    assert.deepEqual(niveles, [...niveles].sort((a, b) => a - b), `${cat}: niveles desordenados`);
  }

  // ────────────────────────────────────────────────────────────────────────
  // 2. Reglas de política del producto, con una plantilla sintética
  //    (así se comprueban los dos caminos aunque hoy sólo haya uno publicado)
  // ────────────────────────────────────────────────────────────────────────
  const base = {
    id: 'tpl-sintetica',
    categoria: CATEGORIAS[0],
    nivel: 1,
    nombre: 'Plantilla de prueba',
    descripcion: 'Sólo se usa dentro de este test.',
    url: null,
    preview: null,
  };

  const htmlPendiente = render(Tarjeta, { plantilla: base, onVistaPrevia() {} });
  assert.equal((htmlPendiente.match(/disabled=""/g) || []).length, 2, 'pendiente: ambos botones desactivados');
  assert.ok(!htmlPendiente.includes('href='), 'pendiente: no puede ofrecer destino');

  const htmlPublicada = render(Tarjeta, { plantilla: { ...base, url: 'https://ejemplo.com/' }, onVistaPrevia() {} });
  assert.ok(htmlPublicada.includes('href="https://ejemplo.com/"'), 'publicada: botón enlaza');
  assert.ok(htmlPublicada.includes('target="_blank" rel="noopener noreferrer"'), 'publicada: apertura segura');
  assert.ok(!htmlPublicada.includes('disabled=""'), 'publicada: ningún botón desactivado');

  const modal = render(VistaPrevia, { plantilla: { ...base, url: 'https://ejemplo.com/' }, onCerrar() {} });
  assert.ok(modal.includes('src="https://ejemplo.com/"'), 'el modal incrusta la url');
  assert.ok(modal.includes('role="dialog"'), 'el modal es un diálogo accesible');

  // ────────────────────────────────────────────────────────────────────────
  // 3. Interfaz renderizada en todos los idiomas
  //    (filtros de varias selecciones, contadores, orden y limpiar todo)
  // ────────────────────────────────────────────────────────────────────────
  // Los tres ejes, igual que en App.jsx. `todas` es la clave del chip que
  // apaga el grupo entero.
  const GRUPOS = [
    { campo: 'categoria', clave: 'cat', titulo: 'gal.categoria', todas: 'gal.todas', opciones: CATEGORIAS },
    { campo: 'tipoPagina', clave: 'tipo', titulo: 'gal.tipo', todas: 'gal.todos', opciones: TIPOS_PAGINA },
    { campo: 'estilo', clave: 'estilo', titulo: 'gal.estilo', todas: 'gal.todos', opciones: ESTILOS },
  ];
  const TOTAL_CHIPS = GRUPOS.reduce((n, g) => n + 1 + g.opciones.length, 0); // 12 hoy

  // Las claves nuevas existen sólo en español; `t()` hace el respaldo, igual
  // que en la página, así que el test usa la misma regla.
  const txt = (codigo, clave) => TEXTOS[codigo][clave] ?? TEXTOS.es[clave];

  // Contadores tal como los arma App.jsx: sobre lo que deja pasar el
  // buscador, no sobre el total fijo del catálogo.
  const conteosDe = (base) => Object.fromEntries(GRUPOS.map((g) => [g.campo, {
    '': base.length,
    ...Object.fromEntries(g.opciones.map((op) => [op, base.filter((p) => p[g.campo] === op).length])),
  }]));

  const construir = (activos = {}) => GRUPOS.map((g) => ({ ...g, activos: activos[g.campo] ?? new Set() }));
  const pintar = (grupos, extras = {}) => render(Filtros, {
    grupos, conteos: conteosDe(PLANTILLAS), total: PLANTILLAS.length, ...extras,
  });

  // ── 3a. Comportamiento de los filtros (una sola vez, en español) ────────
  {
    const sinActivos = pintar(construir());
    assert.equal((sinActivos.match(/aria-pressed=/g) || []).length, TOTAL_CHIPS, 'faltan chips de los tres grupos');
    assert.equal((sinActivos.match(/aria-pressed="true"/g) || []).length, GRUPOS.length, 'sin selección: sólo «Todos» de cada grupo');
    assert.ok(!/Limpiar todo/.test(sinActivos), 'sin activos no puede verse «Limpiar todo»');
    // Los filtros usan aria-pressed; aria-selected sólo lo usa la lista de
    // sugerencias del buscador, que aquí está cerrada.
    assert.ok(!/<button[^>]*aria-selected=/.test(sinActivos), 'los chips conservan aria-pressed, no aria-selected');

    // Varias categorías y un tipo encendidos a la vez.
    const varios = pintar(construir({
      categoria: new Set(['Abogados', 'Odontología']),
      tipoPagina: new Set(['landing']),
    }), { hayActivos: true });
    assert.equal((varios.match(/aria-pressed="true"/g) || []).length, 4, 'dos categorías + un tipo: 3 encendidos y «Todos» de estilo');
    assert.ok(varios.includes('aria-pressed="true">Abogados'), 'Abogados sigue encendido');
    assert.ok(varios.includes('aria-pressed="true">Odontología'), 'Odontología se enciende sin apagar la anterior');
    assert.ok(varios.includes('aria-pressed="true">Landing'), 'el tipo de página se enciende con las categorías');
    assert.ok(varios.includes('aria-pressed="false">Todas'), '«Todas» se apaga cuando hay categorías encendidas');
    assert.ok(/Limpiar todo/.test(varios), 'con activos sí se ve «Limpiar todo»');

    // Cada filtro encendido tiene su equis individual y nombre accesible.
    for (const nombre of ['Abogados', 'Odontología', 'Landing']) {
      assert.ok(varios.includes(`aria-label="${txt('es', 'filtros.quitar').replace('{c}', nombre)}"`), `falta la equis de «${nombre}»`);
    }
    assert.equal((varios.match(/chip--quitar/g) || []).length, 3, 'tres filtros activos con su equis');

    // Todo es botón: nada de cajas clicables.
    assert.ok(!/<div[^>]*onclick/i.test(varios), 'no puede haber divs clicables en los filtros');

    // Los contadores salen de la lista que pasa el buscador, no del total.
    const una = PLANTILLAS.slice(0, 1);
    const soloUna = pintar(construir(), { conteos: conteosDe(una), total: una.length });
    assert.match(soloUna, />Todas<span class="chip__n" aria-hidden="true">1<\/span>/, 'contador «Todas» recalculado a 1');
    assert.match(soloUna, />Abogados<span class="chip__n" aria-hidden="true">1<\/span>/, 'contador «Abogados» recalculado a 1');
    assert.match(soloUna, />Educación<span class="chip__n" aria-hidden="true">0<\/span>/, 'contador «Educación» recalculado a 0');
    assert.ok(soloUna.includes(txt('es', 'gal.total').replace('{n}', 1)), 'el total mostrado es el de la búsqueda');
  }

  // ── 3b. Etiquetas correctas en los 8 idiomas ────────────────────────────
  for (const { codigo } of IDIOMAS) {
    globalThis.localStorage = { getItem: (clave) => (clave === 'tuplus-idioma' ? codigo : null) };
    const textos = TEXTOS[codigo];
    assert.ok(textos, `falta el bloque de idioma «${codigo}»`);

    const filtros = pintar(construir());
    assert.equal((filtros.match(/aria-pressed=/g) || []).length, TOTAL_CHIPS, `${codigo}: faltan chips`);

    for (const grupo of GRUPOS) {
      assert.ok(filtros.includes(txt(codigo, grupo.titulo)), `${codigo}: falta el título «${txt(codigo, grupo.titulo)}»`);
      assert.ok(
        filtros.includes(`aria-pressed="true">${txt(codigo, grupo.todas)}`),
        `${codigo}: falta «${txt(codigo, grupo.todas)}» de ${grupo.campo}`,
      );
      for (const opcion of grupo.opciones) {
        const etiqueta = txt(codigo, `${grupo.clave}.${String(opcion).replace(/\s+/g, '-')}`);
        assert.ok(filtros.includes(`>${etiqueta}<span`), `${codigo}: falta la opción «${etiqueta}»`);
      }
    }

    assert.ok(filtros.includes(txt(codigo, 'gal.total').replace('{n}', PLANTILLAS.length)), `${codigo}: total visible`);

    // Selector de orden con sus tres opciones.
    assert.ok(filtros.includes(txt(codigo, 'gal.orden')), `${codigo}: falta la etiqueta de orden`);
    for (const opcion of ['ord.relevancia', 'ord.nuevo', 'ord.nombre']) {
      assert.ok(filtros.includes(`>${txt(codigo, opcion)}</option>`), `${codigo}: falta la opción «${txt(codigo, opcion)}»`);
    }

    for (const p of PLANTILLAS) {
      const html = render(Tarjeta, { plantilla: p, onVistaPrevia() {} });
      assert.ok(html.includes(p.nivel === null ? textos['tar.independiente'] : textos['tar.nivel'].replace('{n}', p.nivel)), `${codigo}/${p.id}: falta la clasificación`);
      assert.ok(html.includes(textos['tar.vista']), `${codigo}/${p.id}: falta «Vista previa»`);
      assert.ok(html.includes(textos['tar.abrir']), `${codigo}/${p.id}: falta «Abrir plantilla»`);
      if (p.url) {
        assert.ok(html.includes(`href="${p.url}"`), `${codigo}/${p.id}: no enlaza a su destino`);
        if (p.preview) {
          assert.ok(html.includes('<img'), `${codigo}/${p.id}: no muestra la captura`);
          assert.ok(html.includes('loading="lazy"'), `${codigo}/${p.id}: la imagen debe cargar en diferido`);
        } else {
          assert.ok(html.includes(textos['tar.pendiente']), `${codigo}/${p.id}: captura pendiente sin aviso`);
        }
      } else {
        assert.equal((html.match(/disabled=""/g) || []).length, 2, `${codigo}/${p.id}: dos botones desactivados`);
        assert.ok(html.includes(textos['tar.pronto']), `${codigo}/${p.id}: falta «Próximamente»`);
        assert.ok(!html.includes('href='), `${codigo}/${p.id}: pendiente con destino activo`);
        assert.ok(html.includes(textos['tar.pendiente']), `${codigo}/${p.id}: hueco sin leyenda`);
      }
    }
  }
  delete globalThis.localStorage;

  const total = PLANTILLAS.length;
  const conUrl = PLANTILLAS.filter((p) => p.url).length;
  const conCaptura = PLANTILLAS.filter((p) => p.preview).length;
  console.log(`OK: ${total} plantillas con id únicos; niveles ordenados en ${CATEGORIAS.length} categorías.`);
  console.log(`OK: ${conUrl} publicadas y ${total - conUrl} pendientes, sin destinos inventados.`);
  console.log(`OK: las ${conCaptura} capturas declaradas existen en public/.`);
  console.log('OK: pendientes con ambos botones desactivados; publicadas con apertura segura.');
  console.log(`OK: interfaz y contadores correctos en los ${IDIOMAS.length} idiomas.`);
} finally {
  await server.close();
}
