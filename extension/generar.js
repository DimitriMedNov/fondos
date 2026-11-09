// Fondos abstractos dibujados aquí mismo con Cairo (sin internet), a la medida exacta de cada
// pantalla. Todos oscuros. 11 estilos: aquí ondas en capas, manchas de papel cortado, arcos con
// relieve y tubos con luz de borde; en estilos-luz.js aurora, hilos de seda, esferas y rejilla neón;
// en estilos-formas.js anillos, dunas y polígonos.
// Solo usa Cairo y GLib, así que se puede probar fuera de GNOME Shell con `gjs -m`.

import Cairo from 'cairo';
import GLib from 'gi://GLib';

import {PALETAS, aclarar, azar, enEscala, entre, mezclar, onda, oscurecer, rgb, sombra} from './pintura.js';
import {ESTILOS_LUZ} from './estilos-luz.js';
import {ESTILOS_FORMAS} from './estilos-formas.js';

// 1. Ondas en capas, como curvas de nivel, del color de atrás al de adelante (ejemplo morado/naranja).
function ondas(cr, w, h, paleta) {
    const L = Math.hypot(w, h) / 2;
    const angulo = azar([Math.PI / 4, 3 * Math.PI / 4, -Math.PI / 4, -3 * Math.PI / 4]) + entre(-0.25, 0.25);
    const capas = Math.round(entre(7, 10));
    const amplitud = Math.min(w, h) * entre(0.06, 0.12);
    const frecuencia = entre(2.5, 4.5) / L;
    const formas = Array.from({length: capas}, (_, i) => {
        const d = -L * 0.75 + (i / (capas - 1)) * L * 1.45;
        const o = onda(3);
        return c => {
            c.save();
            c.translate(w / 2, h / 2);
            c.rotate(angulo);
            c.moveTo(L * 1.2, -L * 1.2);
            for (let v = -L * 1.2; v <= L * 1.2; v += 6)
                c.lineTo(d + amplitud * o(v * frecuencia), v);
            c.lineTo(L * 1.2, L * 1.2);
            c.closePath();
            c.restore();
        };
    });
    cr.setSourceRGB(...rgb(paleta.fondo));
    cr.paint();
    const s = Math.min(w, h);
    formas.forEach((forma, i) => {
        sombra(cr, w, h, forma, {radio: s * 0.02, alfa: 0.55, dx: -s * 0.006, dy: -s * 0.004});
        const color = enEscala(paleta.colores, i / (capas - 1));
        // Cada capa con un degradado leve para que no se vea plana.
        const g = new Cairo.LinearGradient(0, 0, w, h);
        g.addColorStopRGB(0, ...oscurecer(color, 0.12));
        g.addColorStopRGB(1, ...aclarar(color, 0.05));
        forma(cr);
        cr.setSource(g);
        cr.fill();
    });
}

// 2. Manchas de papel cortado: figuras orgánicas con capas hacia adentro (ejemplo azul y negro).
function manchas(cr, w, h, paleta) {
    const s = Math.min(w, h);
    const [base, ...tintas] = paleta.colores;
    const contraste = azar(tintas.slice(-3));
    cr.setSourceRGB(...rgb(paleta.fondo));
    cr.paint();
    const cuantas = Math.round(entre(3, 5) * Math.max(w, h) / s);
    for (let m = 0; m < cuantas; m++) {
        const cx = entre(-0.1, 1.1) * w, cy = entre(-0.1, 1.1) * h;
        const R = s * entre(0.3, 0.55);
        const o = onda(3, true);
        const anillos = Math.round(entre(3, 6));
        for (let a = 0; a < anillos; a++) {
            const r = R * (1 - a / anillos * 0.85);
            const desplaza = a * s * 0.012;
            const forma = c => {
                for (let i = 0; i <= 120; i++) {
                    const t = i / 120 * Math.PI * 2;
                    const rr = r * (1 + 0.3 * o(t));
                    const x = cx + desplaza + rr * Math.cos(t), y = cy - desplaza + rr * Math.sin(t) * 0.85;
                    if (i === 0)
                        c.moveTo(x, y);
                    else
                        c.lineTo(x, y);
                }
                c.closePath();
            };
            sombra(cr, w, h, forma, {radio: s * 0.018, alfa: 0.7, dx: s * 0.006, dy: s * 0.008});
            const color = a % 2 === 0 ? rgb(contraste) : rgb(base);
            const g = new Cairo.RadialGradient(cx - R * 0.3, cy - R * 0.3, 0, cx, cy, R * 1.4);
            g.addColorStopRGB(0, ...aclarar(color, 0.12));
            g.addColorStopRGB(1, ...oscurecer(color, 0.25));
            forma(cr);
            cr.setSource(g);
            cr.fill();
        }
    }
}

// 3. Arcos con relieve sobre fondo de estrías diagonales (ejemplo gris plata/grafito).
function arcos(cr, w, h, paleta, oscuro) {
    const s = Math.min(w, h);
    const fondo = rgb(paleta.fondo);
    cr.setSourceRGB(...fondo);
    cr.paint();
    // Estrías: líneas diagonales con brillo de un lado y sombra del otro.
    const paso = s * entre(0.035, 0.05);
    const L = w + h;
    cr.setLineWidth(paso * 0.18);
    for (let k = -L; k < L; k += paso) {
        cr.setSourceRGBA(...(oscuro ? aclarar(fondo, 0.08) : [1, 1, 1]), oscuro ? 0.6 : 0.55);
        cr.moveTo(k, 0);
        cr.lineTo(k + h, h);
        cr.stroke();
        cr.setSourceRGBA(0, 0, 0, oscuro ? 0.35 : 0.08);
        cr.moveTo(k + paso * 0.22, 0);
        cr.lineTo(k + paso * 0.22 + h, h);
        cr.stroke();
    }
    // Arcos: varias "U" una dentro de otra, cada una con sombra, cuerpo y brillo.
    const grupos = Math.max(1, Math.round(Math.max(w, h) / s * entre(0.8, 1.3)));
    for (let gq = 0; gq < grupos; gq++) {
        // Los grupos se reparten a lo largo del lado largo de la pantalla.
        const cx = w > h ? (gq + entre(0.35, 0.65)) / grupos * w : entre(0.35, 0.65) * w;
        const cy = w > h ? entre(0.4, 0.7) * h : (gq + entre(0.35, 0.65)) / grupos * h;
        const R = s * entre(0.25, 0.38);
        const giro = azar([0, Math.PI / 4, -Math.PI / 4, Math.PI * 0.75]) + entre(-0.1, 0.1);
        const n = Math.round(entre(4, 7));
        const grosor = R / n * 0.78;
        for (let i = 0; i < n; i++) {
            const r = R - i * (R / n);
            const camino = c => {
                c.save();
                c.translate(cx, cy);
                c.rotate(giro);
                c.moveTo(-r, L);
                c.lineTo(-r, 0);
                c.arc(0, 0, r, Math.PI, 2 * Math.PI);
                c.lineTo(r, L);
                c.restore();
            };
            // Sombra del trazo grueso, dibujada en la superficie chica.
            sombra(cr, w, h, c => {
                camino(c);
                c.setLineWidth(grosor);
                c.strokePreserve();
                c.newPath();
            }, {radio: s * 0.012, alfa: oscuro ? 0.8 : 0.35, dx: s * 0.008, dy: s * 0.01});
            const base = enEscala(paleta.colores, 0.3 + 0.7 * (i / n));
            camino(cr);
            cr.setLineWidth(grosor);
            const g = new Cairo.LinearGradient(cx - R, cy - R, cx + R, cy + R);
            g.addColorStopRGB(0, ...aclarar(base, oscuro ? 0.12 : 0.35));
            g.addColorStopRGB(1, ...oscurecer(base, oscuro ? 0.35 : 0.1));
            cr.setSource(g);
            cr.stroke();
            // Brillo fino en el borde interior.
            camino(cr);
            cr.setLineWidth(grosor * 0.12);
            cr.setSourceRGBA(1, 1, 1, oscuro ? 0.12 : 0.5);
            cr.save();
            cr.translate(-grosor * 0.3, -grosor * 0.3);
            cr.stroke();
            cr.restore();
        }
    }
}

// 4. Tubos que serpentean sobre negro, con luz de color en el borde (ejemplo laberinto).
function tubos(cr, w, h, paleta, oscuro) {
    const s = Math.min(w, h);
    const celda = s / entre(5, 8);
    const cols = Math.ceil(w / celda) + 1, filas = Math.ceil(h / celda) + 1;
    const usado = new Set();
    const libre = (x, y) => x >= -1 && y >= -1 && x <= cols && y <= filas && !usado.has(`${x},${y}`);
    const caminos = [];
    const horizontal = Math.random() < 0.6;
    for (let intento = 0; intento < cols * filas; intento++) {
        let x = Math.floor(entre(-1, cols + 1)), y = Math.floor(entre(-1, filas + 1));
        if (!libre(x, y))
            continue;
        const puntos = [[x, y]];
        usado.add(`${x},${y}`);
        let dir = horizontal ? [1, 0] : [0, 1];
        for (let paso = 0; paso < 60; paso++) {
            const opciones = [dir, dir, dir, [dir[1], dir[0]], [-dir[1], -dir[0]]]
                .filter(([dx, dy]) => libre(x + dx, y + dy));
            if (!opciones.length)
                break;
            dir = azar(opciones);
            x += dir[0];
            y += dir[1];
            usado.add(`${x},${y}`);
            puntos.push([x, y]);
        }
        if (puntos.length > 2)
            caminos.push(puntos);
    }
    const fondo = rgb(paleta.fondo);
    cr.setSourceRGB(...fondo);
    cr.paint();
    const ancho = celda * 0.62;
    const luzA = rgb(paleta.colores.at(-1)), luzB = rgb(paleta.colores.at(-2));
    for (const puntos of caminos) {
        const trazo = c => {
            puntos.forEach(([px, py], i) => {
                const X = px * celda, Y = py * celda;
                if (i === 0)
                    c.moveTo(X, Y);
                else
                    c.lineTo(X, Y);
            });
        };
        cr.setLineJoin(Cairo.LineJoin.ROUND);
        cr.setLineCap(Cairo.LineCap.ROUND);
        // Sombra al piso.
        sombra(cr, w, h, c => {
            trazo(c);
            c.setLineWidth(ancho);
            c.setLineJoin(Cairo.LineJoin.ROUND);
            c.setLineCap(Cairo.LineCap.ROUND);
            c.strokePreserve();
            c.newPath();
        }, {radio: s * 0.02, alfa: oscuro ? 0.9 : 0.35, dx: celda * 0.08, dy: celda * 0.12});
        // Cuerpo del tubo: capas de afuera hacia adentro, del color del borde al del centro.
        const luz = Math.random() < 0.5 ? luzA : luzB;
        const borde = oscuro ? mezclar(fondo, luz, 0.55) : oscurecer(luz, 0.1);
        const centro = oscuro ? aclarar(fondo, 0.04) : aclarar(rgb(paleta.fondo), 0.4);
        const pasos = 10;
        for (let k = 0; k < pasos; k++) {
            const t = k / (pasos - 1);
            trazo(cr);
            cr.setLineWidth(ancho * (1 - t * 0.75));
            cr.setSourceRGB(...mezclar(borde, centro, Math.pow(t, 0.45)));
            cr.stroke();
        }
        // Reflejo arriba a la izquierda.
        cr.save();
        cr.translate(-ancho * 0.18, -ancho * 0.18);
        trazo(cr);
        cr.setLineWidth(ancho * 0.08);
        cr.setSourceRGBA(1, 1, 1, oscuro ? 0.12 : 0.5);
        cr.stroke();
        cr.restore();
    }
}

export const ESTILOS = {ondas, manchas, arcos, tubos, ...ESTILOS_LUZ, ...ESTILOS_FORMAS};

const nombreBonito = clave => clave[0].toUpperCase() + clave.slice(1);

// Dibuja un fondo oscuro de ancho × alto píxeles y devuelve {bytes (PNG), titulo, autor, enlace,
// fuente, id, ext}. estilo y paleta (nombre) son opcionales: al azar si no se dan.
export function generar(ancho, alto, {estilo, paleta: nombrePaleta} = {}) {
    const nombre = estilo ?? azar(Object.keys(ESTILOS));
    const paleta = PALETAS.find(p => p.nombre === nombrePaleta) ?? azar(PALETAS);
    const sup = new Cairo.ImageSurface(Cairo.Format.RGB24, ancho, alto);
    const cr = new Cairo.Context(sup);
    ESTILOS[nombre](cr, ancho, alto, paleta, true);
    cr.$dispose();
    const [fd, temporal] = GLib.file_open_tmp('fondos-XXXXXX.png');
    GLib.close(fd);
    sup.writeToPNG(temporal);
    sup.finish();
    const [, datos] = GLib.file_get_contents(temporal);
    GLib.unlink(temporal);
    const id = `generado-${nombre}-${GLib.uuid_string_random().slice(0, 8)}`;
    return {bytes: new GLib.Bytes(datos), titulo: `${nombreBonito(nombre)} · ${paleta.nombre}`, autor: 'Generado',
        enlace: '', fuente: 'Generado', id, ext: 'png'};
}
