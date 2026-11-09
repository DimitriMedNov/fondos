// Herramientas comunes para dibujar los fondos generados: azar, colores, paletas, sombra suave y
// ruido. Las usan generar.js (ondas, manchas, arcos, tubos) y los estilos nuevos de estilos-luz.js
// y estilos-formas.js. Solo usa Cairo, así que se puede probar fuera de GNOME Shell con `gjs -m`.

import Cairo from 'cairo';

export const azar = lista => lista[Math.floor(Math.random() * lista.length)];
export const entre = (a, b) => a + Math.random() * (b - a);

// Paletas, todas oscuras: fondo + colores de atrás hacia adelante. Pocas tintas por paleta.
export const PALETAS = [
    {nombre: 'Atardecer', fondo: '#1c1626', colores: ['#241a33', '#3b1f45', '#5e2550', '#8c2f55', '#c2404f', '#e8673f', '#f59e4c']},
    {nombre: 'Azul eléctrico', fondo: '#06060c', colores: ['#0d0d1f', '#14148a', '#2323e0', '#3d3dff', '#6c5cff']},
    {nombre: 'Grafito', fondo: '#141416', colores: ['#1b1b1e', '#232327', '#2c2c31', '#36363c', '#424249']},
    {nombre: 'Brasa', fondo: '#070606', colores: ['#120c0b', '#3a0f0a', '#8a1d10', '#d2401c', '#ff7a3d']},
    {nombre: 'Océano', fondo: '#04121a', colores: ['#062030', '#0a3346', '#0f4c5c', '#16707a', '#2fa39a', '#7fd1b9']},
    {nombre: 'Uva', fondo: '#120a1f', colores: ['#1d1033', '#2e1652', '#47207a', '#6a2fa8', '#9a5bd6', '#d6a6ff']},
    {nombre: 'Bosque', fondo: '#060d0a', colores: ['#0b1a13', '#10291d', '#17402b', '#1f5c3b', '#3b8a57', '#8fd18a']},
    {nombre: 'Neón', fondo: '#07040d', colores: ['#140a24', '#2a0f45', '#5a127a', '#b0167f', '#ff2e88', '#29e0ff']},
    {nombre: 'Medianoche', fondo: '#050811', colores: ['#0a1022', '#111a38', '#1b2a55', '#2c4278', '#c9a14a', '#f2d48a']},
    {nombre: 'Rubí', fondo: '#0c0507', colores: ['#1a080d', '#330d18', '#5c1226', '#8f1a37', '#c8304f', '#f27a8a']},
    {nombre: 'Aurora', fondo: '#03070d', colores: ['#06121f', '#0b2a3a', '#0f5c5c', '#19a37a', '#6ee08f', '#b28cff']},
    {nombre: 'Cobre', fondo: '#0b0806', colores: ['#17110c', '#2b1e14', '#4a311d', '#7a4f2a', '#b8793d', '#e8b06a']},
];

export function rgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
}

export function mezclar(a, b, t) {
    return a.map((v, i) => v + (b[i] - v) * t);
}

// Color en la posición t (0..1) de la lista de colores.
export function enEscala(colores, t) {
    const c = colores.map(rgb);
    const x = Math.min(0.9999, Math.max(0, t)) * (c.length - 1);
    const i = Math.floor(x);
    return mezclar(c[i], c[i + 1], x - i);
}

export const aclarar = (c, t) => mezclar(c, [1, 1, 1], t);
export const oscurecer = (c, t) => mezclar(c, [0, 0, 0], t);

// Promedio de 3×3 vecinos (suma de 9 copias corridas, cada una a 1/9). En la superficie chica es
// barato y evita la cuadrícula que deja agrandarla.
function suavizar(sup) {
    const copia = new Cairo.ImageSurface(Cairo.Format.ARGB32, sup.getWidth(), sup.getHeight());
    const k = new Cairo.Context(copia);
    k.setSourceSurface(sup, 0, 0);
    k.paint();
    k.$dispose();
    const c = new Cairo.Context(sup);
    c.setOperator(Cairo.Operator.CLEAR);
    c.paint();
    c.setOperator(Cairo.Operator.ADD);
    for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
            c.setSourceSurface(copia, dx, dy);
            c.getSource().setExtend(Cairo.Extend.PAD);
            c.paintWithAlpha(1 / 9);
        }
    }
    c.$dispose();
    copia.finish();
}

// Desenfoque barato: dibuja en una superficie chica y la estira con filtro gaussiano, sin recorrer
// píxeles en JavaScript. dibujar(c) pinta lo que quiera (con su color) en coordenadas de la pantalla.
export function difuminado(cr, w, h, radio, alfa, dibujar) {
    const f = Math.max(2, radio);
    const chica = new Cairo.ImageSurface(Cairo.Format.ARGB32, Math.ceil(w / f) + 2, Math.ceil(h / f) + 2);
    const c = new Cairo.Context(chica);
    c.scale(1 / f, 1 / f);
    dibujar(c);
    c.$dispose();
    suavizar(chica);
    suavizar(chica);
    // Se agranda al doble varias veces con filtro bilineal: de un salto quedan bloques escalonados.
    let actual = chica, escala = 1;
    while (escala * 2 < f) {
        const mayor = new Cairo.ImageSurface(Cairo.Format.ARGB32, actual.getWidth() * 2, actual.getHeight() * 2);
        const m = new Cairo.Context(mayor);
        m.scale(2, 2);
        m.setSourceSurface(actual, 0, 0);
        m.getSource().setFilter(Cairo.Filter.BILINEAR);
        m.paint();
        m.$dispose();
        actual.finish();
        actual = mayor;
        escala *= 2;
    }
    cr.save();
    cr.scale(f / escala, f / escala);
    cr.setSourceSurface(actual, 0, 0);
    cr.getSource().setFilter(Cairo.Filter.BILINEAR);
    cr.paintWithAlpha(alfa);
    cr.restore();
    actual.finish();
}

// Sombra suave de una forma (camino(c) solo traza, sin pintar).
export function sombra(cr, w, h, camino, {radio, alfa, dx = 0, dy = 0, color = [0, 0, 0]}) {
    difuminado(cr, w, h, radio, alfa, c => {
        c.translate(dx, dy);
        camino(c);
        c.setSourceRGB(...color);
        c.fill();
    });
}

// Ruido suave: suma de senos con fases al azar (no se repite entre fondos).
// cerrada: frecuencias enteras, para que una figura cerrada termine donde empieza.
export function onda(n = 3, cerrada = false) {
    const partes = Array.from({length: n}, (_, i) => ({k: cerrada ? i + 2 : entre(0.6, 1.4) * (i + 1), fase: entre(0, Math.PI * 2), a: 1 / (i + 1)}));
    const total = partes.reduce((s, p) => s + p.a, 0);
    return t => partes.reduce((s, p) => s + p.a * Math.sin(p.k * t + p.fase), 0) / total;
}

// Viñeta: oscurece las orillas para que el centro destaque y los iconos se lean bien.
export function vineta(cr, w, h, fuerza = 0.55) {
    const g = new Cairo.RadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.hypot(w, h) * 0.6);
    g.addColorStopRGBA(0, 0, 0, 0, 0);
    g.addColorStopRGBA(1, 0, 0, 0, fuerza);
    cr.setSource(g);
    cr.paint();
}
