// Estilos generados con luz sobre fondo oscuro: aurora (manchas de color difuminadas), hilos de seda
// (cientos de curvas finas que brillan), esferas 3D flotando y rejilla neón en perspectiva.
// Cada estilo recibe (cr, ancho, alto, paleta).

import Cairo from 'cairo';

import {aclarar, azar, difuminado, enEscala, entre, mezclar, onda, oscurecer, rgb, sombra, vineta} from './pintura.js';

// 5. Aurora: manchas grandes de color muy difuminadas, como luz detrás de vidrio esmerilado.
function aurora(cr, w, h, paleta) {
    const s = Math.min(w, h);
    cr.setSourceRGB(...rgb(paleta.fondo));
    cr.paint();
    const tintas = paleta.colores.slice(-4);
    difuminado(cr, w, h, s * 0.08, 0.9, c => {
        const cuantas = Math.round(entre(4, 7) * Math.max(w, h) / s);
        for (let i = 0; i < cuantas; i++) {
            const color = rgb(azar(tintas));
            c.setSourceRGBA(...oscurecer(color, entre(0.15, 0.45)), entre(0.5, 0.9));
            c.save();
            c.translate(entre(0, w), entre(h * 0.1, h));
            c.rotate(entre(0, Math.PI));
            c.scale(1, entre(0.25, 0.6));
            c.arc(0, 0, s * entre(0.25, 0.5), 0, Math.PI * 2);
            c.restore();
            c.fill();
        }
    });
    vineta(cr, w, h, 0.6);
}

// 6. Hilos de seda: muchas curvas finas paralelas que se tuercen juntas y brillan en el centro.
function hilos(cr, w, h, paleta) {
    const s = Math.min(w, h);
    cr.setSourceRGB(...rgb(paleta.fondo));
    cr.paint();
    const bandas = Math.round(entre(1, 3));
    for (let b = 0; b < bandas; b++) {
        const o1 = onda(3), o2 = onda(3);
        const centro = entre(0.3, 0.7) * h, amplitud = h * entre(0.15, 0.3), grueso = s * entre(0.12, 0.3);
        const hilosPorBanda = Math.round(entre(60, 110));
        const color = enEscala(paleta.colores, entre(0.6, 1));
        cr.setLineWidth(Math.max(1, s / 900));
        for (let i = 0; i < hilosPorBanda; i++) {
            const t = i / (hilosPorBanda - 1);
            // Más brillo en el medio de la banda, se apaga hacia las orillas.
            const brillo = Math.sin(t * Math.PI);
            cr.setSourceRGBA(...mezclar(color, [1, 1, 1], brillo * 0.25), 0.08 + 0.45 * brillo);
            for (let x = -20; x <= w + 20; x += 8) {
                const u = x / w * Math.PI * 2;
                const y = centro + amplitud * o1(u) + (t - 0.5) * grueso * (1 + 0.8 * o2(u * 1.3));
                if (x === -20)
                    cr.moveTo(x, y);
                else
                    cr.lineTo(x, y);
            }
            cr.stroke();
        }
    }
    vineta(cr, w, h, 0.5);
}

// 7. Esferas: bolas 3D de distintos tamaños con luz de un lado, sombra y reflejo del otro.
function esferas(cr, w, h, paleta) {
    const s = Math.min(w, h);
    const fondo = rgb(paleta.fondo);
    const g0 = new Cairo.LinearGradient(0, 0, 0, h);
    g0.addColorStopRGB(0, ...aclarar(fondo, 0.04));
    g0.addColorStopRGB(1, ...oscurecer(fondo, 0.4));
    cr.setSource(g0);
    cr.paint();
    const cuantas = Math.round(entre(5, 9) * Math.max(w, h) / s);
    const bolas = Array.from({length: cuantas}, () => ({x: entre(0, w), y: entre(0, h), r: s * Math.pow(Math.random(), 2) * 0.22 + s * 0.02}))
        .sort((a, b) => a.r - b.r); // las chicas atrás
    const luz = [-0.4, -0.45];
    for (const {x, y, r} of bolas) {
        const color = enEscala(paleta.colores, entre(0.45, 1));
        sombra(cr, w, h, c => c.arc(x, y, r, 0, Math.PI * 2), {radio: r * 0.3, alfa: 0.75, dx: r * 0.25, dy: r * 0.35});
        const g = new Cairo.RadialGradient(x + luz[0] * r, y + luz[1] * r, r * 0.05, x, y, r * 1.05);
        g.addColorStopRGB(0, ...aclarar(color, 0.35));
        g.addColorStopRGB(0.5, ...color);
        g.addColorStopRGB(1, ...oscurecer(color, 0.75));
        cr.arc(x, y, r, 0, Math.PI * 2);
        cr.setSource(g);
        cr.fill();
        // Luz rebotada en el borde de abajo.
        const rebote = new Cairo.RadialGradient(x - luz[0] * r * 0.9, y - luz[1] * r * 0.9, 0, x - luz[0] * r * 0.9, y - luz[1] * r * 0.9, r * 0.6);
        rebote.addColorStopRGBA(0, ...aclarar(color, 0.2), 0.25);
        rebote.addColorStopRGBA(1, ...color, 0);
        cr.arc(x, y, r, 0, Math.PI * 2);
        cr.setSource(rebote);
        cr.fill();
    }
    vineta(cr, w, h, 0.45);
}

// 8. Rejilla neón: piso de líneas en perspectiva que se pierde en el horizonte, con un sol rayado.
function rejilla(cr, w, h, paleta) {
    const s = Math.min(w, h);
    const horizonte = h * entre(0.5, 0.62);
    const neon = rgb(paleta.colores.at(-1)), neon2 = rgb(paleta.colores.at(-2));
    const cielo = new Cairo.LinearGradient(0, 0, 0, horizonte);
    cielo.addColorStopRGB(0, ...rgb(paleta.fondo));
    cielo.addColorStopRGB(1, ...mezclar(rgb(paleta.fondo), neon2, 0.25));
    cr.setSource(cielo);
    cr.paint();
    // Sol con franjas horizontales recortadas abajo.
    const R = s * entre(0.18, 0.28), sx = w * entre(0.3, 0.7), sy = horizonte - R * 0.35;
    difuminado(cr, w, h, s * 0.04, 0.6, c => {
        c.arc(sx, sy, R * 1.25, 0, Math.PI * 2);
        c.setSourceRGB(...neon2);
        c.fill();
    });
    cr.save();
    cr.arc(sx, sy, R, 0, Math.PI * 2);
    cr.clip();
    const gs = new Cairo.LinearGradient(0, sy - R, 0, sy + R);
    gs.addColorStopRGB(0, ...aclarar(neon, 0.2));
    gs.addColorStopRGB(1, ...neon2);
    cr.setSource(gs);
    cr.paint();
    cr.setSourceRGB(...mezclar(rgb(paleta.fondo), neon2, 0.25));
    for (let k = 0; k < 7; k++) {
        const y = sy + k * R * 0.14, alto = R * 0.02 * (k + 1);
        cr.rectangle(sx - R, y, 2 * R, alto);
    }
    cr.fill();
    cr.restore();
    // Piso.
    cr.setSourceRGB(...oscurecer(rgb(paleta.fondo), 0.3));
    cr.rectangle(0, horizonte, w, h - horizonte);
    cr.fill();
    const lineas = c => {
        const columnas = 28;
        for (let i = -columnas; i <= columnas; i++) {
            c.moveTo(w / 2 + i * s * 0.01, horizonte);
            c.lineTo(w / 2 + i * w * 0.12, h * 1.5);
        }
        for (let k = 1; k < 18; k++) {
            const y = horizonte + (h - horizonte) * Math.pow(k / 17, 2.2);
            c.moveTo(0, y);
            c.lineTo(w, y);
        }
    };
    cr.save();
    cr.rectangle(0, horizonte, w, h - horizonte);
    cr.clip();
    difuminado(cr, w, h, s * 0.006, 0.9, c => {
        lineas(c);
        c.setLineWidth(s * 0.006);
        c.setSourceRGB(...neon);
        c.stroke();
    });
    lineas(cr);
    cr.setLineWidth(Math.max(1, s * 0.0015));
    cr.setSourceRGBA(...aclarar(neon, 0.4), 0.9);
    cr.stroke();
    // Neblina en el horizonte.
    const niebla = new Cairo.LinearGradient(0, horizonte, 0, horizonte + (h - horizonte) * 0.5);
    niebla.addColorStopRGBA(0, ...oscurecer(rgb(paleta.fondo), 0.2), 1);
    niebla.addColorStopRGBA(1, 0, 0, 0, 0);
    cr.setSource(niebla);
    cr.paint();
    cr.restore();
    vineta(cr, w, h, 0.4);
}

export const ESTILOS_LUZ = {aurora, hilos, esferas, rejilla};
