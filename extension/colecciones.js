// Colecciones de fondos que la comunidad de Linux comparte en GitHub, solo las carpetas de arte
// abstracto, minimalista, degradados, ondas, polígonos y generativo. La lista de archivos se pide a
// la API de GitHub una vez por semana (sin cuenta deja 60 consultas por hora) y se guarda en
// <carpeta de fondos>/colecciones.json; las imágenes se bajan de raw.githubusercontent.com.
// Cada imagen bajada se mide (tamaño y qué tan oscura es) y la medida se guarda en el mismo archivo:
// las claras no se vuelven a bajar nunca y las chicas no se bajan para pantallas que no cubren.

import GLib from 'gi://GLib';

import {MAX_BYTES, azar, cubre, pedir, pedirJSON, revisar} from './red.js';

const REPOS = [
    {repo: 'dharmx/walls', carpetas: ['abstract', 'minimal', 'poly', 'geometry', 'wave']},
    {repo: 'zhichaoh/catppuccin-wallpapers', carpetas: ['minimalistic', 'gradients', 'waves', 'mandelbrot', 'patterns']},
    {repo: 'FrenzyExists/wallpapers', carpetas: ['Blobs And Waves', 'Monochrome']},
    {repo: 'rose-pine/wallpapers', carpetas: ['generative']},
    {repo: 'AngelJumbo/gruvbox-wallpapers', carpetas: ['wallpapers/vector graphics', 'wallpapers/renders']},
    {repo: 'dracula/wallpaper', carpetas: ['second-collection/soft-waves', 'second-collection/waves']},
];
const DURA_LISTA = 7 * 24 * 3600; // segundos
const MIN_BYTES = 150 * 1024; // las más chicas suelen ser de baja resolución
const INTENTOS = 10;
const ES_IMAGEN = /\.(jpe?g|png)$/i;
const CLARA = /(^|[/_-])light([/_.-]|$)/i; // versiones claras de un mismo fondo

// Archivos de imagen de un repo dentro de sus carpetas elegidas: [{ruta, carpeta}].
async function listar({repo, carpetas}, cancelable) {
    const {tree = []} = await pedirJSON(`https://api.github.com/repos/${repo}/git/trees/HEAD?recursive=1`, cancelable);
    return tree.filter(f => f.type === 'blob' && ES_IMAGEN.test(f.path) && !CLARA.test(f.path) &&
            f.size >= MIN_BYTES && f.size < MAX_BYTES)
        .map(f => ({ruta: f.path, carpeta: f.path.split('/').slice(0, -1).join('/')}))
        .filter(f => carpetas.some(c => f.carpeta === c || f.carpeta.startsWith(`${c}/`)));
}

function leer(archivo) {
    try {
        const [, datos] = GLib.file_get_contents(archivo);
        return JSON.parse(new TextDecoder().decode(datos));
    } catch {
        return null; // no hay lista todavía
    }
}

// {repos: {repo: [{ruta, carpeta}]}, medidas: {'repo/ruta': {ancho, alto, oscura}}, hora}.
// La lista se rehace si tiene más de una semana o cambió la lista de repos; las medidas se quedan.
async function cargar(archivo, cancelable) {
    const guardada = leer(archivo);
    const ahora = GLib.get_real_time() / 1e6;
    const mismosRepos = REPOS.every(r => guardada?.repos?.[r.repo]);
    if (guardada && mismosRepos && ahora - guardada.hora < DURA_LISTA)
        return guardada;
    const repos = {};
    for (const r of REPOS) {
        try {
            repos[r.repo] = await listar(r, cancelable);
        } catch (e) {
            if (cancelable?.is_cancelled())
                throw e;
            repos[r.repo] = guardada?.repos?.[r.repo] ?? []; // GitHub falló: se queda la lista vieja
        }
    }
    const datos = {hora: ahora, repos, medidas: guardada?.medidas ?? {}};
    if (Object.values(repos).some(l => l.length))
        GLib.file_set_contents(archivo, JSON.stringify(datos));
    return datos;
}

export async function deColecciones(ancho, alto, carpeta, cancelable) {
    const archivo = GLib.build_filenamev([carpeta, 'colecciones.json']);
    const datos = await cargar(archivo, cancelable);
    const {repos, medidas} = datos;
    // Se saltan las ya medidas que no sirven para esta pantalla.
    const posibles = repo => repos[repo].filter(({ruta}) => {
        const m = medidas[`${repo}/${ruta}`];
        return !m || (m.oscura && cubre(m.ancho, m.alto, ancho, alto));
    });
    const conImagenes = () => Object.keys(repos).filter(r => posibles(r).length);
    if (!conImagenes().length)
        throw new Error('No pude leer las colecciones de GitHub.');
    let ultimo = new Error('Ninguna imagen de las colecciones sirvió.');
    try {
        for (let i = 0; i < INTENTOS; i++) {
            // Primero la colección, con peso según la raíz de cuántas tiene (la grande no acapara y la
            // chica no se repite tanto), y luego la imagen.
            const quedan = conImagenes();
            if (!quedan.length)
                break;
            const pesos = quedan.map(r => Math.sqrt(posibles(r).length));
            let tiro = Math.random() * pesos.reduce((a, b) => a + b, 0);
            const repo = quedan.find((r, k) => (tiro -= pesos[k]) <= 0) ?? quedan.at(-1);
            const {ruta, carpeta: tema} = azar(posibles(repo));
            const camino = ruta.split('/').map(p => GLib.uri_escape_string(p, null, false)).join('/');
            try {
                const bytes = await pedir(`https://raw.githubusercontent.com/${repo}/HEAD/${camino}`, cancelable);
                const img = revisar(bytes);
                medidas[`${repo}/${ruta}`] = {ancho: img.ancho, alto: img.alto, oscura: img.oscura};
                if (!img.oscura || !cubre(img.ancho, img.alto, ancho, alto))
                    continue;
                const nombre = ruta.split('/').pop().replace(ES_IMAGEN, '').replace(/[_-]+/g, ' ');
                return {bytes, titulo: `${nombre} · ${img.ancho}x${img.alto}`, autor: repo,
                    enlace: `https://github.com/${repo}/blob/HEAD/${camino}`, fuente: `GitHub (${tema.split('/').pop()})`,
                    id: `github-${GLib.compute_checksum_for_string(GLib.ChecksumType.MD5, repo + ruta, -1).slice(0, 10)}`,
                    ext: ruta.split('.').pop().toLowerCase()};
            } catch (e) {
                if (cancelable?.is_cancelled())
                    throw e;
                ultimo = e;
            }
        }
        throw ultimo;
    } finally {
        GLib.file_set_contents(archivo, JSON.stringify(datos));
    }
}
