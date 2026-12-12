import { useMemo, useState } from 'react';
import { CATEGORIAS, ESTILOS, PLANTILLAS, TIPOS_PAGINA } from './data/plantillas.js';
import { usePreferencias } from './i18n/Preferencias.jsx';
import { buscarPlantillas } from './utils/busquedaPlantillas.js';
import './App.css';
import Intro from './components/Intro/Intro.jsx';
import Header from './components/Header/Header.jsx';
import Hero from './components/Hero/Hero.jsx';
import Filtros from './components/Filtros/Filtros.jsx';
import TarjetaPlantilla from './components/TarjetaPlantilla/TarjetaPlantilla.jsx';
import VistaPrevia from './components/VistaPrevia/VistaPrevia.jsx';
import Contacto from './components/Contacto/Contacto.jsx';
import Footer from './components/Footer/Footer.jsx';

const VACIO = () => new Set();

// Los tres ejes de filtrado. `campo` es la propiedad real de la plantilla,
// `clave` el prefijo de sus textos traducidos y `titulo`/`todas` las claves
// generales del grupo. Sólo datos: los etiquetados los hace Filtros.
const GRUPOS = [
  { campo: 'categoria', dato: 'categoria', titulo: 'gal.categoria', todas: 'gal.todas', clave: 'cat', opciones: CATEGORIAS },
  { campo: 'tipoPagina', dato: 'tipoPagina', titulo: 'gal.tipo', todas: 'gal.todos', clave: 'tipo', opciones: TIPOS_PAGINA },
  { campo: 'estilo', dato: 'estilo', titulo: 'gal.estilo', todas: 'gal.todos', clave: 'estilo', opciones: ESTILOS },
  { campo: 'nivel', dato: 'nivel', titulo: 'gal.nivel', todas: 'gal.todos', clave: 'nivel', opciones: [1, 2, 3, 'independiente'] },
  { campo: 'disponibilidad', dato: 'disponibilidad', titulo: 'gal.disponibilidad', todas: 'gal.todos', clave: 'disponibilidad', opciones: ['disponible', 'pendiente'] },
];
const valorGrupo = (p, campo) => campo === 'nivel' ? (p.nivel ?? 'independiente') : campo === 'disponibilidad' ? (p.url ? 'disponible' : 'pendiente') : p[campo];

// 'relevancia' conserva el orden del archivo; 'nombre' ordena con reglas
// españolas para que Álvarez quede antes que Zapata; 'nuevo' pone primero
// los identificadores más altos, que son los que se agregaron al final.
function ordenar(lista, orden) {
  if (orden === 'nombre') return [...lista].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  if (orden === 'nuevo') return [...lista].sort((a, b) => b.id.localeCompare(a.id));
  return lista;
}

export default function App() {
  const { t } = usePreferencias();
  const [conjuntos, setConjuntos] = useState(() => Object.fromEntries(GRUPOS.map((g) => [g.campo, VACIO()])));
  const [busqueda, setBusqueda] = useState('');
  const [orden, setOrden] = useState('relevancia');
  const [abierta, setAbierta] = useState(null);

  // Lo que pasa el buscador, antes de aplicar los grupos. De aquí salen los
  // contadores, para que cambien al escribir y no muestren el total fijo.
  const base = useMemo(() => buscarPlantillas(PLANTILLAS, busqueda), [busqueda]);

  const grupos = useMemo(
    () => GRUPOS.map((g) => ({ ...g, activos: conjuntos[g.campo] })),
    [conjuntos]
  );

  const conteos = useMemo(() => {
    const salida = {};
    for (const g of grupos) {
      salida[g.campo] = { '': base.length };
      for (const opcion of g.opciones) {
        salida[g.campo][opcion] = base.filter((p) => valorGrupo(p, g.dato) === opcion).length;
      }
    }
    return salida;
  }, [base, grupos]);

  const visibles = useMemo(() => {
    let lista = base;
    for (const g of grupos) {
      if (g.activos.size) lista = lista.filter((p) => g.activos.has(valorGrupo(p, g.dato)));
    }
    return ordenar(lista, orden);
  }, [base, grupos, orden]);

  const hayActivos = busqueda.trim() !== '' || Object.values(conjuntos).some((s) => s.size > 0);

  // Encender no apaga las demás: se agrega o se quita del conjunto.
  const alternar = (campo, valor) =>
    setConjuntos((prev) => {
      const actual = prev[campo];
      const siguiente = new Set(actual);
      if (siguiente.has(valor)) siguiente.delete(valor);
      else siguiente.add(valor);
      return { ...prev, [campo]: siguiente };
    });

  const vaciarGrupo = (campo) =>
    setConjuntos((prev) => ({ ...prev, [campo]: VACIO() }));

  const limpiarTodo = () => {
    setConjuntos(Object.fromEntries(GRUPOS.map((g) => [g.campo, VACIO()])));
    setBusqueda('');
    setOrden('relevancia');
  };

  return (
    <>
      <Intro />
      <a className="saltar" href="#galeria">{t('saltar')}</a>
      <Header />
      <main>
        <Hero />
        <section id="galeria" className="galeria" aria-labelledby="galeria-titulo">
          <div className="contenedor">
            <h2 id="galeria-titulo">{t('gal.titulo')}</h2>
            <Filtros
              grupos={grupos}
              conteos={conteos}
              onAlternar={alternar}
              onVaciar={vaciarGrupo}
              total={visibles.length}
              disponibles={visibles.filter((p) => p.url).length}
              busqueda={busqueda}
              onBusqueda={setBusqueda}
              sugerencias={base}
              orden={orden}
              onOrden={setOrden}
              hayActivos={hayActivos}
              onLimpiarTodo={limpiarTodo}
            />
            {visibles.length ? (
              <ul className="rejilla">
                {visibles.map((p) => (
                  <li key={p.id}>
                    <TarjetaPlantilla plantilla={p} onVistaPrevia={() => setAbierta(p)} />
                  </li>
                ))}
              </ul>
            ) : (
              <div className="galeria__vacio">
                <h3>{t('gal.sinResultados')}</h3>
                <p>{t('gal.sinResultadosAyuda')}</p>
                <button className="btn btn-claro" type="button" onClick={limpiarTodo}>
                  {t('filtros.limpiar')}
                </button>
              </div>
            )}
          </div>
        </section>
        <Contacto />
      </main>
      <Footer />
      {abierta && <VistaPrevia plantilla={abierta} onCerrar={() => setAbierta(null)} />}
    </>
  );
}
