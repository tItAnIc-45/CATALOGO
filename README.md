# TUPLUS · Galería de plantillas

Galería de plantillas web de TUPLUS (CEL-TPL-01), hecha con React y Vite. Muestra cada plantilla con su vista previa y enlaza a la versión publicada.

## Ejecutar en local

Requiere Node 20 o superior.

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # genera dist/
npm run preview    # prueba el build
```

## Estructura

```
src/
  assets/            Recursos e identidad visual (logo)
  components/        Un componente por carpeta: Nombre/Nombre.jsx + Nombre.css
    Header/  Hero/  Filtros/  TarjetaPlantilla/  VistaPrevia/  Footer/  Marca/
  data/plantillas.js Datos del catálogo de plantillas
public/
  previews/          Capturas de vista previa de las plantillas
  App.jsx, App.css   Arma la página
  index.css          Tokens de marca, reinicio y botones
  main.jsx           Punto de entrada
```

## Agregar o cambiar una plantilla

Edita solo `src/data/plantillas.js`:

- `url`: dirección del sitio publicado. Con `null` la tarjeta muestra "Próximamente".
- `preview`: miniatura. Guarda la imagen en `public/previews/` y referencia su ruta pública, por ejemplo `./previews/abogados-n1.png`.
- `estilo` (opcional): texto o lista de textos que también se pueden encontrar con el buscador.

## Buscador de plantillas

El buscador de la galería compara el texto sin distinguir mayúsculas ni tildes. Busca
en el nombre, la descripción, la categoría y, si está definido, el estilo. Si no
encuentra coincidencias directas, prueba los sinónimos y después intenta de nuevo
quitando el último carácter escrito para tolerar errores de tipeo.

Los sinónimos se mantienen en `src/utils/busquedaPlantillas.js`, en el objeto
`SINONIMOS`. Agrega una propiedad con el término que suelen escribir los usuarios
y como valor el término que aparece en el catálogo, ambos en minúsculas y sin
tildes. Por ejemplo, `dentista: 'odontologia'`. Los términos de destino deben
coincidir con el contenido de las plantillas para producir resultados.

Al escribir aparecen sugerencias basadas en las plantillas encontradas. Se pueden
recorrer con las flechas, elegir con `Enter` y cerrar con `Escape`. El contador de
resultados se anuncia a lectores de pantalla; cuando no hay coincidencias, la
galería muestra alternativas y permite limpiar la búsqueda.

Los textos de la interfaz del buscador se encuentran en el bloque `es` de
`src/i18n/textos.js`. Los demás idiomas usan estos textos como alternativa si no
tienen una traducción propia.

## Despliegue

Cada cambio fusionado en `main` ejecuta `npm ci && npm run build` y publica `dist/` en GitHub Pages (ver pestaña *Actions*). Por eso `main` siempre debe estar estable.

## Cómo trabajar

1. Desde la rama develop subir sus cambios a mas tardar en viernes de cada semana.
2. Haz tus cambios y confirma (commit) con un mensaje claro.
3. Otra persona, distinta de quien lo escribió, lo revisa. Y el encargado a mas tardar el sabado lo subira a main.

Reglas: nadie sube directo a `main`; no se suben claves ni datos reales de clientes.
