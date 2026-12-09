# Registro de cambios

Toda entrada sigue el formato: **qué cambió, por qué, dónde y cómo se comprobó.**
Las fechas son de fusión en `develop`.

---

## 2026-12-05 — Capturas de Odontología (paso 0 de la T5)

**Rama:** `feat/fotos-odontologia` → merge en `develop`
**Commits:** `8c4b233` + merge `869d5d0`
**Tarea del plan:** T5 · paso 0 · Fotos de Odontología *(sin dependencias)*

### Por qué

Odontología era la **única categoría sin ninguna vista previa**: sus tres plantillas
tenían `preview: null` y sus tarjetas mostraban «Vista previa pendiente», aunque los
tres sitios están publicados y funcionando. Con T1 los datos ya estaban listos y no
hacía falta esperar a nadie.

### Qué cambió

| Archivo | Cambio |
|---|---|
| `public/previews/odontologia-n1.png` | **Nuevo**, 1080×728, 496 KB |
| `public/previews/odontologia-n2.png` | **Nuevo**, 1080×728, 549 KB |
| `public/previews/odontologia-n3.png` | **Nuevo**, 1080×728, 638 KB |
| `src/data/plantillas.js` | Los tres `preview: null` de Odontología (`tpl-002`, `tpl-006`, `tpl-007`) pasan a apuntar a su captura. |

### Cómo se capturaron

1. Se abrió cada sitio publicado en el navegador y se capturó el **primer pliegue**
   a 1296 px, como el resto del catálogo.
2. Se redimensionó a **1080 px de ancho** con ImageMagick, para coincidir con las
   capturas existentes (`abogados-n1`, `educacion-n1`, etc.).
3. En la **nivel 2** había un modal promocional que reaparecía solo; se ocultó con
   CSS inyectado antes de capturar, para que la vista previa muestre la página y no
   el aviso.

### Estado de las capturas

```
Categoría      Nivel 1            Nivel 2            Nivel 3
Abogados       ✅ con captura      ✅ con captura      ⬜ sin captura
Odontología    ✅ con captura      ✅ con captura      ✅ con captura   ← nuevo
Educación      ✅ con captura      ✅ con captura      ⬜ sin captura

9 plantillas · 7 con captura · 2 sin captura
```

### Comprobaciones

| Caso | Resultado |
|---|---|
| `npm test` | 🟢 «las **7** capturas declaradas existen en public/» (era 4) |
| `npm run build` | 🟢 sin errores |
| Tarjetas de Odontología en la galería | 🟢 las 3 muestran su imagen |
| Imágenes cargadas en el navegador | 🟢 7 de 7, `naturalWidth > 0` |

### Observaciones pendientes

1. **Faltan 2 capturas**: `abogados-n3` y `educacion-n3`. Son el resto de la T5.
2. **Las tres capturas de Odontología pesan 1.7 MB en total.** Las existentes ya
   llegaban a 988 KB, así que no es una regresión, pero si el catálogo crece
   convendrá pasarlas a JPEG o reducir el peso.

---

## 2026-12-05 — Filtros de varias selecciones y orden

**Rama:** `feat/filtros-multiseleccion` → merge en `develop`
**Commits:** `652f0bb`
**Tarea del plan:** T4 · Filtros multiselección y orden

### Por qué

El filtro de categoría era de **selección única**: encender «Abogados» apagaba
«Odontología». Con tres plantillas por categoría no se podía ver, por ejemplo, todo
lo que es de Abogados **y** todo lo que es de Odontología en una sola pantalla.
Además sólo existía un eje (categoría), cuando T1 ya había cargado los datos de
`tipoPagina` y `estilo`, y el orden estaba fijado por el archivo.

### Qué cambió

| Archivo | Cambio |
|---|---|
| `src/App.jsx` | Estado `conjuntos` con tres `Set` en vez de una sola cadena. Constante `GRUPOS` (los tres ejes), `ordenar()` con `localeCompare('es')`, `base` (lo que deja pasar el buscador), `conteos` derivados de `base`, `visibles`, `alternar`, `vaciarGrupo` y `limpiarTodo`. |
| `src/components/Filtros/Filtros.jsx` | Recibe `grupos`/`conteos` como props planos y los etiqueta con claves (`cat.`, `tipo.`, `estilo.`). Chip «Todos» que vacía el grupo, fila de activos con ✕ individual, `select` de orden y botón «Limpiar todo». |
| `src/components/Filtros/Filtros.css` | `.filtros` pasa a columna; nuevos `.filtros__grupos`, `.filtros__grupo`, `.chip__n`, `.filtros__activos`, `.filtros__barra`, `.filtros__orden`. Altura mínima de 44 px en chips y select. |
| `src/i18n/textos.js` | 10 claves nuevas en el bloque `es`: `gal.tipo`, `gal.estilo`, `gal.todos`, `gal.orden`, `ord.relevancia`, `ord.nuevo`, `ord.nombre`, `filtros.limpiar`, `filtros.quitar`, `filtros.activos`. |
| `scripts/verificar-catalogo.mjs` | Sección 3 reescrita para los props nuevos (ver más abajo). |
| `capturas/` | **Nuevo.** `t4-filtros-computadora.png` (1281×864) y `t4-filtros-celular.png` (390×844), con dos categorías y un tipo encendidos. |

### Cómo funciona

1. **Encender no apaga.** `alternar(campo, valor)` copia el `Set` y agrega o quita
   un valor. El chip «Todas»/«Todos» llama a `vaciarGrupo`, que deja el `Set` vacío.
2. **Filtrado combinado.** `visibles` parte de `base` (búsqueda) y aplica cada
   grupo sólo si tiene algo encendido. Los grupos se combinan con **Y**, y dentro
   de un grupo con **O**.
3. **Contadores sobre la búsqueda.** `conteos` se deriva de `base`, no de
   `PLANTILLAS`. Al escribir «dentista», el chip «Abogados» baja a 0 y «Odontología»
   se queda en 3.
4. **Orden.** `relevancia` conserva el orden del archivo; `nuevo` ordena `id`
   descendente (no hay campo de fecha); `nombre` usa `localeCompare('es')`.

### Comprobaciones

| Caso | Resultado |
|---|---|
| `npm install` | 🟢 sin vulnerabilidades |
| `npm test` | 🟢 las 5 comprobaciones pasan |
| `npm run build` | 🟢 275 ms, sin errores |
| Abogados + Odontología + Landing a la vez | 🟢 6 tarjetas (3 + 3, todas landing) |
| Chip «Abogados» encendido, luego «Odontología» | 🟢 **sigue encendido Abogados** |
| Escribir «dentista» → conteos | 🟢 Abogados 0, Odontología 3, total 3 |
| Enter en un chip | 🟢 enciende sin apagar las anteriores |
| Espacio en un chip | 🟢 apaga sólo ese |
| Tab entre chips | 🟢 recorre los 12 en orden |
| «Limpiar todo» con Enter | 🟢 vacía búsqueda y filtros, vuelve a 9, el botón desaparece |
| `localeCompare('es')` | 🟢 `Abarca, Águila, Álvarez, eclipse, Época, ñandú, Ñuble, Zamora, Zapata` |
| Consola del navegador | 🟢 sin errores |

### Qué valida la comprobación automática ahora

La sección 3 se reescribió porque seguía esperando los props viejos
(`categoria`/`onCategoria`) y asumía 4 chips con 1 encendido.

- **12 chips** (4 por grupo) y **exactamente 3 encendidos** sin selección: el
  «Todos» de cada grupo.
- Etiquetas de las tres cabeceras (`gal.categoria`, `gal.tipo`, `gal.estilo`) y
  de «Todas»/«Todos» **en los 8 idiomas**, con el mismo respaldo a `es` que usa `t()`.
- Opciones de cada grupo con su contador.
- `gal.total` con el número correcto.
- `gal.orden` con sus **3 opciones**.
- **Dos categorías y un tipo encendidos a la vez**: 4 encendidos, «Todas» apagado,
  3 chips con su equis individual y nombre accesible (`filtros.quitar`).
- «Limpiar todo» **sólo** cuando hay algo activo.
- Contadores recalculados: con una plantilla en la base, «Todas» y «Abogados»
  marcan 1 y «Educación» marca 0.
- Ningún `<div>` clicable: todo es `<button>`.

### Observaciones pendientes

1. **`src/assets/abogados.jpg` (80 KB) sigue sin usar** (desde T1). *Sugerido: borrarlo.*
2. **El buscador sigue dentro de `Filtros.jsx`** (ya ~170 líneas). *Sugerido: extraerlo
   a `src/components/Buscador/` antes de que Luis rebase con T6.*
3. **`filtros.limpiar` se reutiliza en el recuadro de «sin resultados»**, que antes
   usaba `gal.limpiar` («Limpiar búsqueda»). Ahora dice «Limpiar todo» y también
   limpia los filtros, que es lo correcto.
4. **En 390 px el encabezado se solapa**: el logo «TUPLUS» pisa el selector de
   idioma y «Contáctanos» queda cortado. *No es de esta tarea, pero conviene
   arreglarlo en T5.*
5. **Las 3 opciones de orden no se pueden probar con acentos reales**: los nombres
   actuales no tienen los casos difíciles. La comprobación verifica el
   comportamiento con `localeCompare('es')` de forma aislada.

---

## 2026-12-05 — Buscador de plantillas con sinónimos y sugerencias

**Rama:** `feat/buscador-luis` → merge en `develop`
**Commits:** `e9d4549` + merge `d23ffcb`
**Tarea del plan:** T3 · Buscador con autocompletado
**Origen:** integración del paquete `CATALOGO-20261206T005942Z-1-001.zip` (trabajo hecho en
Windows: todos los archivos venían con finales de línea CRLF, se convirtieron a LF antes
de integrar).

### Por qué

La página no tenía ningún buscador, a diferencia de los referentes estudiados
(Webflow, Framer, Wix, ThemeForest). Respondía también al dato de Baymard: el 69 % de
las tiendas no ofrece nada ante errores de escritura.

### Qué cambió

| Archivo | Cambio |
|---|---|
| `src/utils/busquedaPlantillas.js` | **Archivo nuevo.** Normalización de texto, diccionario `SINONIMOS`, función `buscarPlantillas` (3 niveles) y `obtenerSugerencias`. |
| `src/App.jsx` | Estado de búsqueda, combinación con el filtro de categoría, y recuadro de "sin resultados" con botón de limpiar. |
| `src/components/Filtros/Filtros.jsx` | Barra de búsqueda con `role="combobox"`, sugerencias en `role="listbox"`, navegación con ↑ ↓ Enter, `Escape` para cerrar y cierre al salir del campo. |
| `src/components/Filtros/Filtros.css` | Estilos de la barra, la lista desplegable y el resaltado de la opción activa. |
| `src/App.css` | Estilos del recuadro de sin resultados. |
| `src/i18n/textos.js` | 7 claves nuevas en el bloque `es` (`gal.buscar`, `gal.buscarPlaceholder`, `gal.buscarAyuda`, `gal.sugerencias`, `gal.sinResultados`, `gal.sinResultadosAyuda`, `gal.limpiar`). |
| `README.md` | Nueva sección «Buscador de plantillas» con la forma de agregar sinónimos y de cómo funciona. |

### Cómo funciona

1. **Coincidencia directa** sobre nombre + descripción + categoría + estilo, sin
   distinguir mayúsculas ni tildes (`normalize('NFD')`).
2. **Sinónimos**: si no hay coincidencia, traduce los términos escritos
   (`dentista` → `odontologia`, `despacho` → `abogados`, `academia` → `educacion`,
   `tienda` → `comercio`) y vuelve a buscar.
3. **Tolerancia a error de tipeo**: si tampoco hay, quita el último carácter y busca
   de nuevo.

### Comprobaciones

| Caso | Resultado |
|---|---|
| `dentista` → Odontología | 🟢 |
| `Odontología`, `odontologia`, `ODONTOLOGÍA` (tilde y mayúsculas) | 🟢 |
| `despacho` → Abogados · `academia` → Educación | 🟢 |
| `odonto`, `abog` (prefijos) | 🟢 |
| `xyz` → recuadro de sin resultados | 🟢 |
| consulta vacía → se muestran las 9 | 🟢 |
| **`dentistaa` (error en una palabra sinónimo)** | 🔴 **no encuentra nada** |
| `npm test` | 🟢 |
| `npm run build` | 🟢 |

### Observaciones pendientes

1. **Fallo detectado:** el tercer nivel (tolerancia a typos) **sólo repite la
   coincidencia directa**, no vuelve a aplicar los sinónimos. Por eso `dentistaa`
   devuelve vacío: al recortar queda `dentista`, que es una palabra sinónimo y no
   aparece en el texto de las plantillas.
   *Arreglo sugerido: después de recortar, volver a pasar por `SINONIMOS`.*
2. **Las sugerencias salen de `visibles`**, es decir, de los resultados ya filtrados.
   Si la búsqueda no devuelve nada, tampoco hay sugerencias que proponer.
3. **Sólo hay 4 sinónimos por familia** y todos en singular/plural. Falta cubrir
   `clínica`, `legal`, `instituto`, `ecommerce`, etc.
4. **El buscador está dentro de `Filtros.jsx`** (101 líneas), no en su propio
   componente. Funciona, pero convendría extraerlo a `src/components/Buscador/` antes
   de sumarle la multiselección de la T4.

---

## 2026-12-04 — Ordenar el catálogo de plantillas y agregar contadores

**Rama:** `feat/ordenar-plantillas-alvaro` → PR **#32**
**Autor:** @alvarusuloaga-debug · **Commits:** `56e3c22` + merge `73f8c1d`
**Tarea del plan:** T1 · Modelo de datos plano y tres ejes

### Por qué

`src/data/plantillas.js` generaba las plantillas 4 a 9 con un bloque `.flatMap()`
que decidía la dirección web de cada una mediante una cadena de seis comparaciones
del tipo `id === 'tpl-004' ? ... : id === 'tpl-005' ? ...`. Agregar la plantilla 10
obligaba a meter otro caso en esa cadena, y un error de un solo carácter rompía el
destino de una plantilla que ya estaba publicada.

Además sólo existía **un eje de filtrado** (categoría), cuando el plan de mejoras
pide tres: tipo de página, industria y estilo.

### Qué cambió

| Archivo | Cambio |
|---|---|
| `src/data/plantillas.js` | Eliminado el `.flatMap()` y la cadena de seis ternarios. Las 9 plantillas quedan como bloques literales escritos a mano (+138 / −29 líneas). Eliminado también el `.sort()` final: el orden ya está escrito en el archivo. |
| `src/data/plantillas.js` | Nuevos campos en cada plantilla: `tipoPagina`, `estilo`, `funciones` (lista) y `estado`. |
| `src/data/plantillas.js` | Nuevos exports: `TIPOS_PAGINA` (`landing`, `portafolio`, `tienda online`) y `ESTILOS` (`moderno`, `minimalista`, `oscuro`). |
| `src/data/plantillas.js` | Eliminado el `import` de `src/assets/abogados.jpg`, que ya no se usaba. |
| `src/components/Filtros/Filtros.jsx` | Los chips de categoría ahora muestran el contador: `Todas (9)`, `Abogados (3)`, `Odontología (3)`, `Educación (3)`. |
| `src/i18n/textos.js` | 6 claves nuevas en el bloque `es`: `tipo.landing`, `tipo.portafolio`, `tipo.tienda-online`, `estilo.moderno`, `estilo.minimalista`, `estilo.oscuro`. |
| `README.md` | Corregido el error que decía que las vistas previas se guardaban en `src/assets/`: ahora indica `public/previews/` con su ruta pública de referencia. |

### Qué no cambió

- Las 9 direcciones web: idénticas, byte a byte.
- Los 4 nombres de imagen existentes: idénticos.
- Los 9 identificadores (`tpl-001` … `tpl-009`): idénticos.
- La identidad visual: paleta marino y dorado, colibrí, tipografías.
- Ningún destino nuevo ni ninguno borrado.

### Estado actual de los datos

```
Categoría      Nivel 1            Nivel 2            Nivel 3
Abogados       ✅ con captura      ✅ con captura      ⬜ sin captura
Odontología    ⬜ sin captura      ⬜ sin captura      ⬜ sin captura
Educación      ✅ con captura      ✅ con captura      ⬜ sin captura

9 plantillas publicadas · 0 pendientes · 4 con captura · 5 sin captura
```

### Comprobaciones

- `npm test` → 🟢 las 5 comprobaciones pasan
- `npm run build` → 🟢 200 ms, sin errores
- `src/data/plantillas.js` → sin operadores condicionales ni funciones
- La página se ve **idéntica** a antes del cambio, salvo los contadores nuevos

> La comprobación automática agregada el 2026-11-30 **pasó sin necesidad de
> modificarla**, lo que confirma que valida reglas generales y no valores fijos.

### Observaciones pendientes

1. **El contador se calcula dentro de `Filtros.jsx`** filtrando `PLANTILLAS` en cada
   render, en vez de recibirlo calculado desde `App.jsx` como estaba previsto. Funciona
   y el costo es nulo con 9 plantillas, pero acopla el componente al archivo de datos.
   *Sugerido: moverlo a `App.jsx` con `useMemo` cuando arranque la T4.*
2. **`src/assets/abogados.jpg` (80 KB) quedó sin usar.** El `import` se eliminó pero el
   archivo sigue en el repositorio. *Sugerido: borrarlo.*
3. **`TIPOS_PAGINA` y `ESTILOS` todavía no los usa ninguna pantalla.** Están listos para
   la T4 (filtros multiselección).
4. **Todos los campos `estado` valen `publicada`.** Los valores `nuevo` y `proximamente`
   aún no se usan: las insignias correspondientes se agregan en la T5.
5. **El orden ya no se calcula**, depende del orden literal en el archivo. La comprobación
   automática verifica que los niveles queden ordenados dentro de cada categoría.

---

## 2026-11-30 — Comprobación automática del catálogo

**Rama:** `feat/comprobacion-automatica-catalogo` → cherry-pick a `develop`
**Commits:** `2c8952d` (rama) + `5a7ffc9` (en `develop`)
**Tarea del plan:** T2 · Comprobación robusta y ejecutable

### Por qué

`scripts/verificar-catalogo.mjs` afirmaba valores fijos: `PLANTILLAS.length === 9` y
URLs concretas de Vercel. Si alguien agregaba la plantilla 10 **correcta**, el test se
ponía rojo. Además no estaba registrado como `npm test`, no corría en la integración
continua y **ya estaba rojo en `develop`**: afirmaba 3 plantillas publicadas y 6
pendientes, cuando hay 9 publicadas.

### Qué cambió

| Archivo | Cambio |
|---|---|
| `scripts/verificar-catalogo.mjs` | Reescrito para validar **invariantes** en vez de valores fijos (+169 / −42 líneas). |
| `package.json` | Nuevo script: `npm test`. |
| `.github/workflows/static.yml` | `npm ci` y `npm run build` separados, con `npm test` en medio. |
| `.github/workflows/comprobar.yml` | **Nuevo workflow**: corre en cada Pull Request y en cada push a `develop` y `main`. |

### Qué valida ahora

- Identificador único en cada plantilla; categoría dentro de `CATEGORIAS`; nivel en 1-3.
- Cada categoría declarada tiene al menos una plantilla; niveles ordenados dentro de ella.
- Si `url` es `null`, no puede haber `preview`; si hay `preview`, **el archivo debe existir
  en `public/`**.
- Rama de producto, probada con una plantilla sintética: pendiente = 2 botones
  desactivados y sin enlace; publicada = apertura segura en pestaña nueva.
- Modal con `role="dialog"` e incrustado correcto; imagen con `loading="lazy"`.
- Interfaz, contadores y etiquetas correctos en los **8 idiomas**.

### Comprobaciones realizadas

| Prueba | Resultado |
|---|---|
| `npm test` con las 9 plantillas | 🟢 pasa |
| Agregar una plantilla 10ª válida | 🟢 **sigue pasando** |
| Borrar `public/previews/abogados-n1.png` | 🔴 falla (correcto) |
| Repetir el identificador de dos plantillas | 🔴 falla (correcto) |
| Restaurar los datos | 🟢 pasa |
| `npm run build` | 🟢 sin errores |

---

## Sin fecha — Pendientes del plan de mejoras

Detalle completo en las tareas que se repartieron entre Álvaro, Jorge y Luis.

| # | Tarea | Persona | Estado |
|---|---|---|---|
| T1 | Modelo de datos plano y tres ejes | Álvaro | ✅ fusionada 2026-12-04 |
| T2 | Comprobación automática | Jorge | ✅ en `develop` |
| T3 | Buscador con autocompletado | Luis | ✅ fusionada 2026-12-05 |
| T4 | Filtros multiselección y orden | Jorge | ✅ fusionada 2026-12-05 |
| T5 | Fotos de Odontología, insignias y rejilla | Jorge | 🟡 paso 0 hecho (fotos de Odontología) |
| T6 | Colecciones curadas y favoritos | Luis | ⬜ pendiente |

**Orden de fusión:** T5 → T6.
**Conflictos a vigilar:** `src/components/Filtros/Filtros.jsx` quedó en ~170 líneas
con el buscador y los tres grupos dentro; T6 (Luis) debe **rebasar desde `develop`**
antes de tocarlo. `src/App.jsx` ya no lo toca nadie más hasta T6.
