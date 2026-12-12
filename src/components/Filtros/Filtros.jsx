import { useState } from 'react';
import { usePreferencias } from '../../i18n/Preferencias.jsx';
import { obtenerSugerencias } from '../../utils/busquedaPlantillas.js';
import './Filtros.css';

export default function Filtros({
  grupos = [],
  conteos = {},
  onAlternar = () => {},
  onVaciar = () => {},
  total = 0,
  disponibles = 0,
  busqueda = '',
  onBusqueda = () => {},
  sugerencias = [],
  orden = 'relevancia',
  onOrden = () => {},
  hayActivos = false,
  onLimpiarTodo = () => {},
}) {
  const { t } = usePreferencias();
  const [listaAbierta, setListaAbierta] = useState(false);
  const [sugerenciaActiva, setSugerenciaActiva] = useState(-1);
  const idLista = 'galeria-sugerencias';
  const listaSugerencias = obtenerSugerencias(sugerencias, busqueda);

  // Etiqueta de un valor dentro de su grupo: cat.Abogados, tipo.landing,
  // tipo.tienda-online (los espacios se convierten en guiones en la clave).
  const etiqueta = (grupo, valor) =>
    t(`${grupo.clave}.${String(valor).replace(/\s+/g, '-')}`, undefined, valor);
  const etiquetaTodo = (grupo) => t(grupo.todas);

  function elegirSugerencia(indice) {
    const elegida = listaSugerencias[indice];
    if (!elegida) return;
    onBusqueda(elegida);
    setListaAbierta(false);
    setSugerenciaActiva(-1);
  }

  function manejarTeclado(evento) {
    if (evento.key === 'Escape') {
      setListaAbierta(false);
      setSugerenciaActiva(-1);
      return;
    }
    if (evento.key === 'ArrowDown' && listaSugerencias.length) {
      evento.preventDefault();
      setListaAbierta(true);
      setSugerenciaActiva((actual) => (actual + 1) % listaSugerencias.length);
    } else if (evento.key === 'ArrowUp' && listaSugerencias.length) {
      evento.preventDefault();
      setListaAbierta(true);
      setSugerenciaActiva((actual) => (actual <= 0 ? listaSugerencias.length - 1 : actual - 1));
    } else if (evento.key === 'Enter' && listaAbierta && sugerenciaActiva >= 0) {
      evento.preventDefault();
      elegirSugerencia(sugerenciaActiva);
    }
  }

  return (
    <div className="filtros">
      <div className="buscador">
        <label className="buscador__etiqueta" htmlFor="buscar-plantillas">{t('gal.buscar')}</label>
        <p className="sr-only" id="buscar-plantillas-ayuda">{t('gal.buscarAyuda')}</p>
        <input
          id="buscar-plantillas"
          className="buscador__campo"
          type="search"
          role="combobox"
          value={busqueda}
          placeholder={t('gal.buscarPlaceholder')}
          aria-autocomplete="list"
          aria-haspopup="listbox"
          aria-expanded={listaAbierta && listaSugerencias.length > 0}
          aria-controls={idLista}
          aria-activedescendant={listaAbierta && sugerenciaActiva >= 0 ? `${idLista}-${sugerenciaActiva}` : undefined}
          aria-describedby="buscar-plantillas-ayuda"
          onChange={(evento) => {
            onBusqueda(evento.target.value);
            setListaAbierta(true);
            setSugerenciaActiva(-1);
          }}
          onFocus={() => {
            if (busqueda) setListaAbierta(true);
          }}
          onKeyDown={manejarTeclado}
          onBlur={() => {
            setListaAbierta(false);
            setSugerenciaActiva(-1);
          }}
        />
        {busqueda && <button type="button" className="buscador__limpiar" onClick={() => onBusqueda('')} aria-label={t('gal.limpiar')}>×</button>}
        {listaAbierta && listaSugerencias.length > 0 && (
          <ul className="buscador__sugerencias" id={idLista} role="listbox" aria-label={t('gal.sugerencias')}>
            {listaSugerencias.map((sugerencia, indice) => (
              <li
                key={sugerencia}
                id={`${idLista}-${indice}`}
                role="option"
                aria-selected={sugerenciaActiva === indice}
                onMouseDown={(evento) => evento.preventDefault()}
                onClick={() => elegirSugerencia(indice)}
              >
                {sugerencia}
              </li>
            ))}
          </ul>
        )}
      </div>

      <details className="filtros__panel"><summary>{t('gal.filtros')}</summary><div className="filtros__grupos">
        {grupos.map((grupo) => (
          <div key={grupo.campo} className="filtros__grupo">
            <p className="filtros__titulo" id={`titulo-${grupo.campo}`}>{t(grupo.titulo)}</p>
            <div className="filtros__chips" role="group" aria-labelledby={`titulo-${grupo.campo}`}>
              <button
                type="button"
                className="chip"
                aria-pressed={grupo.activos.size === 0}
                onClick={() => onVaciar(grupo.campo)}
              >
                {etiquetaTodo(grupo)}
                <span className="chip__n" aria-hidden="true">{conteos[grupo.campo]?.[''] ?? 0}</span>
              </button>
              {grupo.opciones.map((opcion) => (
                <button
                  key={opcion}
                  type="button"
                  className="chip"
                  aria-pressed={grupo.activos.has(opcion)}
                  onClick={() => onAlternar(grupo.campo, opcion)}
                >
                  {etiqueta(grupo, opcion)}
                  <span className="chip__n" aria-hidden="true">{conteos[grupo.campo]?.[opcion] ?? 0}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div></details>

      {hayActivos && (
        <div className="filtros__activos" role="group" aria-label={t('filtros.activos')}>
          <span className="filtros__activos-etiqueta">{t('filtros.activos')}</span>
          {grupos.flatMap((grupo) =>
            [...grupo.activos].map((valor) => (
              <button
                key={`${grupo.campo}-${valor}`}
                type="button"
                className="chip chip--quitar"
                aria-label={t('filtros.quitar', { c: etiqueta(grupo, valor) })}
                onClick={() => onAlternar(grupo.campo, valor)}
              >
                {etiqueta(grupo, valor)} <span aria-hidden="true">✕</span>
              </button>
            ))
          )}
          {busqueda.trim() && (
            <button
              type="button"
              className="chip chip--quitar"
              aria-label={t('filtros.quitar', { c: busqueda })}
              onClick={() => onBusqueda('')}
            >
              {busqueda} <span aria-hidden="true">✕</span>
            </button>
          )}
        </div>
      )}

      <div className="filtros__barra">
        <label className="filtros__orden" htmlFor="ordenar-plantillas">
          <span>{t('gal.orden')}</span>
          <select id="ordenar-plantillas" value={orden} onChange={(evento) => onOrden(evento.target.value)}>
            <option value="relevancia">{t('ord.relevancia')}</option>
            <option value="nuevo">{t('ord.nuevo')}</option>
            <option value="nombre">{t('ord.nombre')}</option>
          </select>
        </label>

        {hayActivos && (
          <button type="button" className="btn btn-claro" onClick={onLimpiarTodo}>
            {t('filtros.limpiar')}
          </button>
        )}

        <p className="filtros__total" role="status" aria-live="polite">
          {t('gal.total', { n: total })}
          {' · '}{t('gal.disponibles', { n: disponibles })}{' · '}{t('gal.pendientes', { n: total - disponibles })}
        </p>
      </div>
    </div>
  );
}
