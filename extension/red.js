// Descargas y revisión de imágenes, comunes a Wallhaven y a las colecciones de GitHub.
// Solo usa GLib/Soup/GdkPixbuf, así que se puede probar fuera de GNOME Shell con `gjs -m`.

import GdkPixbuf from 'gi://GdkPixbuf';
import GLib from 'gi://GLib';
import Soup from 'gi://Soup?version=3.0';

export const MAX_BYTES = 25 * 1024 * 1024;
const MIN_PROPORCION = 0.75; // la parte recortada debe tener al menos 75 % del ancho de la pantalla
// Qué tan oscura debe ser una imagen (luz de 0 = negro a 1 = blanco).
const MAX_LUZ_MEDIA = 0.3;
const MAX_PARTE_CLARA = 0.12; // como mucho 12 % de la imagen puede ser muy clara

const sesion = new Soup.Session({timeout: 60, user_agent: 'fondos-gnome/3 (github.com/DimitriMedNov/fondos)'});

export const azar = lista => lista[Math.floor(Math.random() * lista.length)];
export const revolver = lista => [...lista].sort(() => Math.random() - 0.5);

export function pedir(url, cancelable) {
    const msg = Soup.Message.new('GET', url);
    if (!msg)
        return Promise.reject(new Error(`Dirección inválida: ${url}`));
    return new Promise((resolver, rechazar) => {
        sesion.send_and_read_async(msg, GLib.PRIORITY_DEFAULT, cancelable, (s, res) => {
            try {
                const bytes = s.send_and_read_finish(res);
                const estado = msg.get_status();
                if (estado !== Soup.Status.OK)
                    throw new Error(`${url.split('/')[2] ?? url} respondió ${estado}`);
                resolver(bytes);
            } catch (e) {
                rechazar(e);
            }
        });
    });
}

export async function pedirJSON(url, cancelable) {
    const bytes = await pedir(url, cancelable);
    return JSON.parse(new TextDecoder().decode(bytes.get_data()));
}

// ¿Una imagen de w × h cubre una pantalla de ancho × alto? Recortada a la forma de la pantalla debe
// quedar casi del ancho de la pantalla.
export function cubre(w, h, ancho, alto) {
    if (!(w > 0 && h > 0))
        return false;
    const recorteAncho = w / h > ancho / alto ? h * ancho / alto : w;
    return recorteAncho >= ancho * MIN_PROPORCION;
}

// Luz de un color '#rrggbb' (0 negro, 1 blanco), como la percibe el ojo.
export function luzDeColor(hex) {
    const n = parseInt(hex.slice(1), 16);
    return (0.2126 * (n >> 16 & 255) + 0.7152 * (n >> 8 & 255) + 0.0722 * (n & 255)) / 255;
}

// Abre la imagen descargada y mide su tamaño y qué tan oscura es (en una copia de 32 × 32).
export function revisar(bytes) {
    const lector = new GdkPixbuf.PixbufLoader();
    lector.write_bytes(bytes);
    lector.close();
    const pixbuf = lector.get_pixbuf();
    if (!pixbuf)
        throw new Error('La imagen no se pudo abrir.');
    const chica = pixbuf.scale_simple(32, 32, GdkPixbuf.InterpType.BILINEAR);
    const px = chica.get_pixels(), canales = chica.get_n_channels(), fila = chica.get_rowstride();
    let suma = 0, claros = 0;
    for (let y = 0; y < 32; y++) {
        for (let x = 0; x < 32; x++) {
            const i = y * fila + x * canales;
            const luz = (0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) / 255;
            suma += luz;
            if (luz > 0.75)
                claros++;
        }
    }
    const luz = suma / 1024;
    return {ancho: pixbuf.get_width(), alto: pixbuf.get_height(), luz,
        oscura: luz <= MAX_LUZ_MEDIA && claros / 1024 <= MAX_PARTE_CLARA};
}

export function abortarTodo() {
    sesion.abort();
}
