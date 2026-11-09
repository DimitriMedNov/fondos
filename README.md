# Fondo del día

Extensión de GNOME que cambia el fondo cada 30 minutos con **fondos abstractos oscuros**: arte de
**Wallhaven** (abstracto, minimalista, 3D, degradados, neón, low poly), de **colecciones de GitHub**
que comparte la comunidad de Linux, o **dibujados en tu compu** (11 estilos). Con varios
monitores pone uno distinto en cada uno, del tamaño y la forma de esa pantalla: uno ancho para el
ultrawide, uno vertical para el monitor vertical.

![Un ultrawide y un monitor vertical, cada uno con su fondo](capturas/escritorio.png)

*Un ultrawide (3440×1440) y un monitor vertical (1080×1920) a su derecha. Lo negro es la zona
donde no hay pantalla: nunca se ve.*

## Qué hace
- **Un fondo por pantalla.** GNOME solo deja poner una imagen para todas las pantallas, así que la
  extensión arma una sola imagen grande donde cada fondo cae justo sobre su monitor (opción
  «spanned» de GNOME). Funciona con monitores de distintos tamaños, verticales y ultrawide.
- **Cambia sola cada 30 minutos** (también al volver de suspender, si ya pasó ese rato). También
  cambia la pantalla de bloqueo.
- **Al conectar o quitar un monitor** vuelve a acomodar el fondo: reusa los fondos actuales que
  tengan la forma de cada pantalla y solo busca fondo para las que no tengan.
- **Solo fondos oscuros.** Cada imagen bajada se abre y se mide: si en promedio es clara o tiene
  mucha parte clara, se descarta y se busca otra.
- **Wallhaven:** busca en [wallhaven.cc](https://wallhaven.cc) por 18 temas (dark abstract,
  minimalism, gradient, 3D abstract, neon, low poly, fluid, amoled…) con la proporción de cada
  pantalla (21:9 para el ultrawide, 9:16 para el vertical), entre las más guardadas como favoritas.
  Solo la categoría general y apta para todo público; quita logos, personajes, autos y gente.
- **Colecciones de GitHub:** carpetas de arte abstracto, minimal, degradados, ondas, polígonos y
  generativo de [dharmx/walls](https://github.com/dharmx/walls),
  [catppuccin-wallpapers](https://github.com/zhichaoh/catppuccin-wallpapers),
  [FrenzyExists/wallpapers](https://github.com/FrenzyExists/wallpapers),
  [rose-pine/wallpapers](https://github.com/rose-pine/wallpapers),
  [gruvbox-wallpapers](https://github.com/AngelJumbo/gruvbox-wallpapers) y
  [dracula/wallpaper](https://github.com/dracula/wallpaper). La lista se pide una vez por semana y
  recuerda las imágenes que no sirvieron (claras o chicas) para no volver a bajarlas.
- **Generados:** dibujados con Cairo a la medida exacta de cada pantalla, sin internet y sin
  repetirse nunca. 11 estilos (ondas, manchas, arcos, tubos, aurora, hilos de seda, esferas,
  rejilla neón, anillos, dunas, polígonos) y 12 paletas oscuras.
- **Todas las fuentes** (la opción normal) elige una al azar por pantalla; si una falla prueba la
  otra, y sin internet genera.
- Sin cuentas ni claves.

## Dónde se controla
<img src="capturas/menu.png" alt="Menú de Fondo del día en los Ajustes rápidos" width="366" align="right">

En los **Ajustes rápidos** (el menú de arriba a la derecha, el del wifi y la batería) aparece
**Fondo del día**:
- El botón prende o apaga el cambio automático.
- La flechita abre el menú: **Otro fondo ahora**, qué fondo hay en cada pantalla (clic: los de
  Wallhaven y GitHub abren su página, los generados abren la imagen), de dónde salen (**Todas las
  fuentes**, **Solo Wallhaven**, **Solo colecciones de GitHub** o **Solo generados**; al elegir
  una, el fondo cambia en ese momento) y la carpeta de fondos.

Los fondos se guardan en `~/.local/share/fondos/` (las últimas 24 imágenes y 6 fondos armados; las más
viejas se borran solas).
<br clear="right">

## Instalar
```bash
git clone https://github.com/DimitriMedNov/fondos.git
cd fondos
./install.sh
```
Cierra sesión y vuelve a entrar. Funciona en GNOME 48 a 51. Necesita `gjs` (viene con GNOME).

`./install.sh --quitar` la quita; tu fondo actual se queda como está.

## Cómo funciona
| Archivo | Qué hace |
|---|---|
| `extension.js` | El botón de Ajustes rápidos, el cambio cada 30 min y el cambio al conectar monitores |
| `componer.js` | Programa aparte (`gjs -m`): consigue una imagen por pantalla, la recorta y arma la imagen final. Corre fuera de GNOME para que el escritorio no se congele con imágenes grandes |
| `fuentes.js` | Elige la fuente; búsqueda en Wallhaven por tema y proporción |
| `colecciones.js` | Colecciones de GitHub: lista semanal y medidas guardadas |
| `red.js` | Descargas y revisión de cada imagen (tamaño y qué tan oscura es) |
| `generar.js` | Estilos ondas, manchas, arcos y tubos, y el registro de los 11 |
| `estilos-luz.js` | Aurora, hilos de seda, esferas y rejilla neón |
| `estilos-formas.js` | Anillos, dunas y polígonos |
| `pintura.js` | Paletas, colores, sombra y difuminado suaves |

Probar el armado sin GNOME (un ultrawide y un vertical a su derecha):
```bash
cd extension
gjs -m componer.js '{"carpeta": "/tmp/fondos", "pantallas": [{"x": 0, "y": 480, "ancho": 3440, "alto": 1440}, {"x": 3440, "y": 0, "ancho": 1080, "alto": 1920}]}'
```

## Licencia
MIT. Las imágenes de Wallhaven y de las colecciones de GitHub son de sus autores; la extensión solo las baja para usarlas de
fondo en tu compu. Los fondos generados son tuyos.
