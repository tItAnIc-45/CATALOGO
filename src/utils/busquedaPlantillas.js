export function normalizarTexto(texto = '') {
  return String(texto)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
}

export const SINONIMOS = {
  dentista: 'odontologia',
  dentistas: 'odontologia',
  despacho: 'abogados',
  despachos: 'abogados',
  academia: 'educacion',
  academias: 'educacion',
  tienda: 'comercio',
  tiendas: 'comercio',
};

function textoPlantilla(plantilla) {
  const estilos = Array.isArray(plantilla.estilo)
    ? plantilla.estilo
    : [plantilla.estilo];
  return normalizarTexto([
    plantilla.nombre,
    plantilla.descripcion,
    plantilla.categoria,
    plantilla.tipoPagina,
    plantilla.nivel ? `nivel ${plantilla.nivel}` : 'independiente',
    ...(plantilla.funciones || []),
    ...(plantilla.palabrasClave || []),
    ...estilos,
  ].filter(Boolean).join(' '));
}

export function buscarPlantillas(plantillas, busqueda) {
  const consulta = normalizarTexto(busqueda);
  if (!consulta) return plantillas;

  const coincidenciasDirectas = plantillas.filter((plantilla) =>
    textoPlantilla(plantilla).includes(consulta)
  );
  if (coincidenciasDirectas.length) return coincidenciasDirectas;

  const terminos = consulta.split(' ');
  const destinos = [...new Set(
    terminos.map((termino) => SINONIMOS[termino]).filter(Boolean)
  )];
  const coincidenciasSinonimos = plantillas.filter((plantilla) =>
    destinos.some((destino) => textoPlantilla(plantilla).includes(destino))
  );
  if (coincidenciasSinonimos.length) return coincidenciasSinonimos;

  if (consulta.length < 2) return [];
  const consultaReducida = consulta.slice(0, -1);
  return plantillas.filter((plantilla) =>
    textoPlantilla(plantilla).includes(consultaReducida)
  );
}

export function obtenerSugerencias(plantillas, busqueda, limite = 5) {
  const consulta = normalizarTexto(busqueda);
  const sugerencias = new Map();

  for (const plantilla of plantillas) {
    const estilos = Array.isArray(plantilla.estilo)
      ? plantilla.estilo
      : [plantilla.estilo];
    for (const texto of [plantilla.nombre, plantilla.categoria, ...estilos]) {
      if (!texto) continue;
      const normalizado = normalizarTexto(texto);
      if (!normalizado || normalizado === consulta || sugerencias.has(normalizado)) continue;
      sugerencias.set(normalizado, texto);
    }
  }

  return [...sugerencias.values()].slice(0, limite);
}
