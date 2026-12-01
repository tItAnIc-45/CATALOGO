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
  const { PLANTILLAS, CATEGORIAS } = await server.ssrLoadModule('/src/data/plantillas.js');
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
    assert.ok(NIVELES.includes(p.nivel), `${p.id}: nivel ${p.nivel} debe ser 1, 2 o 3`);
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
    const niveles = PLANTILLAS.filter((p) => p.categoria === cat).map((p) => p.nivel);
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
  // ────────────────────────────────────────────────────────────────────────
  const opciones = ['Todas', ...CATEGORIAS];
  for (const { codigo } of IDIOMAS) {
    globalThis.localStorage = { getItem: (clave) => (clave === 'tuplus-idioma' ? codigo : null) };
    const textos = TEXTOS[codigo];
    assert.ok(textos, `falta el bloque de idioma «${codigo}»`);

    for (const categoria of opciones) {
      const visibles = PLANTILLAS.filter((p) => categoria === 'Todas' || p.categoria === categoria);
      const esperado = categoria === 'Todas' ? PLANTILLAS.length
        : PLANTILLAS.filter((p) => p.categoria === categoria).length;
      assert.equal(visibles.length, esperado, `${codigo}/${categoria}: contador mal calculado`);

      const filtros = render(Filtros, { categoria, total: visibles.length, onCategoria() {} });
      assert.equal((filtros.match(/aria-pressed="true"/g) || []).length, 1, `${codigo}/${categoria}: un solo chip activo`);
      assert.equal((filtros.match(/aria-pressed=/g) || []).length, opciones.length, `${codigo}/${categoria}: faltan chips`);
      assert.ok(filtros.includes(textos['gal.total'].replace('{n}', visibles.length)), `${codigo}/${categoria}: total visible`);

      const etiqueta = categoria === 'Todas' ? textos['gal.todas'] : textos[`cat.${categoria}`];
      assert.ok(
        filtros.includes(`aria-pressed="true">${etiqueta}`),
        `${codigo}/${categoria}: la etiqueta «${etiqueta}» no coincide`,
      );
    }

    for (const p of PLANTILLAS) {
      const html = render(Tarjeta, { plantilla: p, onVistaPrevia() {} });
      assert.ok(html.includes(textos['tar.nivel'].replace('{n}', p.nivel)), `${codigo}/${p.id}: falta el nivel`);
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
