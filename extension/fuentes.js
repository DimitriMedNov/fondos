// De dónde salen los fondos, sin claves ni cuentas. Todos oscuros:
//  - Wallhaven (wallhaven.cc): arte abstracto, minimalista, 3D e ilustración, buscado con la forma
//    de cada pantalla (21:9 para el ultrawide, 9:16 para el vertical…), así casi no hay que recortar.
//  - Colecciones de GitHub (ver colecciones.js): carpetas de abstracto, minimal, degradados y ondas
//    de repos de fondos de la comunidad de Linux.
//  - Generados: dibujados aquí mismo con Cairo (ver generar.js), sin internet.
// Toda imagen bajada se abre y se mide: si no es oscura, se descarta y se busca otra.
// Solo usa GLib/Soup/GdkPixbuf/Cairo, así que se puede probar fuera de GNOME Shell con `gjs -m`.

import GLib from 'gi://GLib';

import {deColecciones} from './colecciones.js';
import {generar} from './generar.js';
import {MAX_BYTES, abortarTodo, azar, cubre, luzDeColor, pedir, pedirJSON, revisar, revolver} from './red.js';

export {abortarTodo, azar};

// Búsquedas de Wallhaven. Solo la categoría «general» (sin anime ni fotos de gente) y solo
// contenido apto para todo público. Los temas con «-» quitan lo que se cuela en la búsqueda.
const TEMAS = ['dark abstract', 'abstract', 'minimalism', 'dark minimalism', 'gradient', '3D abstract',
    'shapes', 'black background', 'geometry', 'waves', 'neon', 'digital art', 'low poly', 'fluid',
    'amoled', 'simple background', 'lines', 'dark'];
const QUITAR = ' -women -men -cars -anime -logo -Linux -superheroes -cartoon -robot -games -text';
// Proporciones que acepta Wallhaven, como ancho / alto.
const PROPORCIONES = {
    '9x18': 9 / 18, '9x16': 9 / 16, '10x16': 10 / 16, '1x1': 1, '5x4': 5 / 4, '4x3': 4 / 3, '3x2': 3 / 2,
    '16x10': 16 / 10, '16x9': 16 / 9, '21x9': 21 / 9, '32x9': 32 / 9, '48x9': 48 / 9,
};
const PARECIDA = 0.2; // diferencia máxima de proporción aceptada (en logaritmo, ~22 %)
const MAX_LUZ_PALETA = 0.4; // Wallhaven da el color principal: si es claro, ni se baja
const TEMAS_POR_INTENTO = 4;
const CANDIDATAS_POR_TEMA = 3;
const PAGINAS = 3; // de 24 imágenes cada una

// Proporciones de Wallhaven parecidas a la de la pantalla, de la más a la menos parecida.
export function proporcionesPara(ancho, alto) {
    const r = ancho / alto;
    return Object.entries(PROPORCIONES)
        .map(([clave, v]) => [clave, Math.abs(Math.log(v / r))])
        .filter(([, d]) => d <= PARECIDA)
        .sort((a, b) => a[1] - b[1])
        .map(([clave]) => clave);
}

// ¿Sirve para una pantalla de ancho × alto, según lo que dice Wallhaven antes de bajarla?
export function sirve(img, ancho, alto) {
    if (!(img.file_size < MAX_BYTES) || !/\.(jpe?g|png)$/i.test(img.path ?? ''))
        return false;
    if (img.colors?.length && luzDeColor(img.colors[0]) > MAX_LUZ_PALETA)
        return false;
    return cubre(img.dimension_x, img.dimension_y, ancho, alto);
}

async function deWallhavenConTema(tema, ancho, alto, cancelable) {
    const proporciones = proporcionesPara(ancho, alto);
    // Entre las más guardadas como favoritas (las primeras páginas), no entre todas: al azar
    // salen muchas de poca calidad.
    const params = {q: tema + QUITAR, categories: '100', purity: '100', sorting: 'favorites', order: 'desc'};
    if (proporciones.length)
        params.ratios = proporciones.join(',');
    const consulta = Object.entries(params).map(([k, v]) => `${k}=${GLib.uri_escape_string(v, null, false)}`).join('&');
    const buscar = pagina => pedirJSON(`https://wallhaven.cc/api/v1/search?${consulta}&page=${pagina}`, cancelable);
    let {data = []} = await buscar(1 + Math.floor(Math.random() * PAGINAS));
    if (!data.length)
        ({data = []} = await buscar(1)); // ese tema tiene menos páginas
    const candidatas = revolver(data.filter(i => sirve(i, ancho, alto))).slice(0, CANDIDATAS_POR_TEMA);
    for (const img of candidatas) {
        const bytes = await pedir(img.path, cancelable);
        if (!revisar(bytes).oscura)
            continue;
        return {bytes, titulo: `${tema[0].toUpperCase()}${tema.slice(1)} · ${img.resolution}`, autor: '',
            enlace: img.url, fuente: 'Wallhaven', id: `wallhaven-${img.id}`, ext: img.path.split('.').pop().toLowerCase()};
    }
    throw new Error(`Wallhaven no tiene «${tema}» oscuro del tamaño de la pantalla.`);
}

export async function deWallhaven(ancho, alto, cancelable) {
    let ultimo;
    for (const tema of revolver(TEMAS).slice(0, TEMAS_POR_INTENTO)) {
        try {
            return await deWallhavenConTema(tema, ancho, alto, cancelable);
        } catch (e) {
            if (cancelable?.is_cancelled())
                throw e;
            ultimo = e;
        }
    }
    throw ultimo;
}

const DE_INTERNET = {
    wallhaven: (ancho, alto, carpeta, cancelable) => deWallhaven(ancho, alto, cancelable),
    colecciones: deColecciones,
};

// fuente: 'ambas' (todas) | 'wallhaven' | 'colecciones' | 'generados'. Con 'ambas' se elige una
// al azar; si la de internet falla, se prueba la otra y, sin internet, se genera uno aquí mismo.
// carpeta: donde se guarda la lista de las colecciones.
export async function traer(fuente, ancho, alto, cancelable, carpeta) {
    const cual = fuente === 'ambas' ? azar(['wallhaven', 'colecciones', 'generados']) : fuente;
    if (cual === 'generados')
        return generar(ancho, alto);
    const orden = fuente === 'ambas' ? [cual, ...Object.keys(DE_INTERNET).filter(k => k !== cual)] : [cual];
    let ultimo;
    for (const k of orden) {
        try {
            return await DE_INTERNET[k](ancho, alto, carpeta, cancelable);
        } catch (e) {
            if (cancelable?.is_cancelled())
                throw e;
            ultimo = e;
        }
    }
    if (fuente !== 'ambas')
        throw ultimo;
    return generar(ancho, alto);
}
