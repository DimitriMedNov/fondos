// Estilos generados con formas sólidas sobre fondo oscuro: anillos concéntricos con relieve, dunas
// (capas de montañas con niebla y una luna) y polígonos (malla de triángulos con luz de un lado).
// Cada estilo recibe (cr, ancho, alto, paleta).

import Cairo from 'cairo';

import {aclarar, difuminado, enEscala, entre, mezclar, onda, oscurecer, rgb, sombra, vineta} from './pintura.js';

// 9. Anillos: círculos uno dentro de otro, descentrados, cada uno con sombra hacia adentro.
function anillos(cr, w, h, paleta) {
    const s = Math.min(w, h);
    cr.setSourceRGB(...rgb(paleta.fondo));
    cr.paint();
    const cx = entre(0.15, 0.85) * w, cy = entre(0.2, 0.8) * h;
    const R = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy)) * entre(0.9, 1.1);
    const n = Math.round(entre(8, 14));
    // Hacia dónde se corre el centro de cada anillo (le da el efecto de túnel).
    const ang = entre(0, Math.PI * 2), corrimiento = s * entre(0.01, 0.025);
    for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        const r = R * (1 - t * 0.92);
        const x = cx + Math.cos(ang) * corrimiento * i, y = cy + Math.sin(ang) * corrimiento * i;
        const camino = c => c.arc(x, y, r, 0, Math.PI * 2);
        sombra(cr, w, h, camino, {radio: s * 0.02, alfa: 0.7, dx: -corrimiento, dy: -corrimiento * 0.5});
        const color = oscurecer(enEscala(paleta.colores, 0.1 + 0.7 * t), 0.15);
        const g = new Cairo.LinearGradient(x - r, y - r, x + r, y + r);
        g.addColorStopRGB(0, ...aclarar(color, 0.08));
        g.addColorStopRGB(1, ...oscurecer(color, 0.35));
        camino(cr);
        cr.setSource(g);
        cr.fill();
    }
    vineta(cr, w, h, 0.5);
}

// 10. Dunas: capas de montañas suaves, las de atrás más claras por la niebla, con una luna.
function dunas(cr, w, h, paleta) {
    const s = Math.min(w, h);
    const fondo = rgb(paleta.fondo), luz = rgb(paleta.colores.at(-1));
    const cielo = new Cairo.LinearGradient(0, 0, 0, h);
    cielo.addColorStopRGB(0, ...fondo);
    cielo.addColorStopRGB(0.7, ...mezclar(fondo, luz, 0.18));
    cielo.addColorStopRGB(1, ...mezclar(fondo, luz, 0.3));
    cr.setSource(cielo);
    cr.paint();
    // Luna con halo.
    const lx = entre(0.2, 0.8) * w, ly = entre(0.15, 0.35) * h, lr = s * entre(0.04, 0.08);
    difuminado(cr, w, h, s * 0.05, 0.5, c => {
        c.arc(lx, ly, lr * 3, 0, Math.PI * 2);
        c.setSourceRGB(...luz);
        c.fill();
    });
    cr.arc(lx, ly, lr, 0, Math.PI * 2);
    cr.setSourceRGB(...aclarar(luz, 0.5));
    cr.fill();
    const capas = Math.round(entre(5, 8));
    for (let i = 0; i < capas; i++) {
        const t = i / (capas - 1);
        const base = h * (0.45 + 0.5 * t), alto = h * entre(0.08, 0.18) * (1 - t * 0.4);
        const o = onda(4);
        const frec = entre(1.5, 3.5) / w * Math.PI * 2;
        const forma = c => {
            c.moveTo(-10, h + 10);
            for (let x = -10; x <= w + 10; x += 6)
                c.lineTo(x, base - alto * (0.5 + 0.5 * o(x * frec)));
            c.lineTo(w + 10, h + 10);
            c.closePath();
        };
        sombra(cr, w, h, forma, {radio: s * 0.015, alfa: 0.5, dy: -s * 0.006});
        // De atrás (con niebla, color de la luz) hacia adelante (casi negro).
        const color = mezclar(mezclar(fondo, luz, 0.35), oscurecer(fondo, 0.5), Math.pow(t, 0.7));
        const g = new Cairo.LinearGradient(0, base - alto, 0, h);
        g.addColorStopRGB(0, ...aclarar(color, 0.04));
        g.addColorStopRGB(1, ...oscurecer(color, 0.4));
        forma(cr);
        cr.setSource(g);
        cr.fill();
    }
}

// 11. Polígonos: malla de triángulos movidos un poco; cada uno con su tono según la luz.
function poligonos(cr, w, h, paleta) {
    const s = Math.min(w, h);
    const lado = s / entre(6, 10);
    const cols = Math.ceil(w / lado) + 2, filas = Math.ceil(h / lado) + 2;
    const puntos = [];
    for (let j = 0; j < filas; j++) {
        puntos.push([]);
        for (let i = 0; i < cols; i++) {
            const desfase = j % 2 ? lado / 2 : 0;
            puntos[j].push([(i - 1) * lado + desfase + entre(-0.35, 0.35) * lado, (j - 1) * lado + entre(-0.35, 0.35) * lado]);
        }
    }
    const ang = entre(0, Math.PI * 2);
    const dx = Math.cos(ang), dy = Math.sin(ang);
    const L = Math.abs(dx) * w + Math.abs(dy) * h;
    const triangulo = (a, b, c) => {
        const mx = (a[0] + b[0] + c[0]) / 3, my = (a[1] + b[1] + c[1]) / 3;
        // Posición a lo largo del degradado + un poco de ruido para que se note cada cara.
        const t = ((mx - w / 2) * dx + (my - h / 2) * dy) / L + 0.5;
        const color = oscurecer(enEscala(paleta.colores, Math.min(1, Math.max(0, t)) * 0.85), entre(0, 0.35));
        cr.moveTo(...a);
        cr.lineTo(...b);
        cr.lineTo(...c);
        cr.closePath();
        cr.setSourceRGB(...color);
        cr.fillPreserve();
        cr.setLineWidth(1);
        cr.stroke(); // tapa las rendijas entre triángulos
    };
    for (let j = 0; j < filas - 1; j++) {
        for (let i = 0; i < cols - 1; i++) {
            const p = puntos[j][i], q = puntos[j][i + 1], r = puntos[j + 1][i], u = puntos[j + 1][i + 1];
            if (j % 2) {
                triangulo(p, q, u);
                triangulo(p, u, r);
            } else {
                triangulo(p, q, r);
                triangulo(q, u, r);
            }
        }
    }
    vineta(cr, w, h, 0.55);
}

export const ESTILOS_FORMAS = {anillos, dunas, poligonos};
