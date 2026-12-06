import { useState } from 'react';
import { CATEGORIAS, PLANTILLAS } from '../../data/plantillas.js';
import { usePreferencias } from '../../i18n/Preferencias.jsx';
import { obtenerSugerencias } from '../../utils/busquedaPlantillas.js';
import './Filtros.css';

export default function Filtros({
  categoria,
  onCategoria,
  total,
  busqueda = '',
  onBusqueda = () => {},
  sugerencias = [],
}) {
  const { t } = usePreferencias();
  const opciones = ['Todas', ...CATEGORIAS];
  const [listaAbierta, setListaAbierta] = useState(false);
  const [sugerenciaActiva, setSugerenciaActiva] = useState(-1);
  const idLista = 'galeria-sugerencias';
  const listaSugerencias = obtenerSugerencias(sugerencias, busqueda);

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
      <div className="filtros__chips" role="group" aria-label={t('gal.categoria')}>
        {opciones.map((c) => (
          <button key={c} type="button" className="chip" aria-pressed={categoria === c} onClick={() => onCategoria(c)}>
            {c === 'Todas' ? t('gal.todas') : t(`cat.${c}`, undefined, c)} ({c === 'Todas' ? PLANTILLAS.length : PLANTILLAS.filter((p) => p.categoria === c).length})
          </button>
        ))}
      </div>
      <p className="filtros__total" role="status" aria-live="polite">
        {t('gal.total', { n: total })}
      </p>
    </div>
  );
}
