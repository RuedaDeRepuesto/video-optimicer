# Video Optimizer

Aplicación de escritorio para compresión y procesamiento local de videos. Construida con Angular, Electron y FFmpeg.

## Características

* **Ajustes de calidad:** Presets (baja, media, alta) usando H.264 o VP9.
* **Resolución:** Escalado por porcentaje o medidas exactas (con soporte para recortar o escalar).
* **FPS:** Ajuste manual o mantener originales.
* **Audio:** Opción para remover la pista de audio.
* **Procesamiento local:** Utiliza binarios de FFmpeg empaquetados (`@ffmpeg-installer/ffmpeg`), no requiere conexión a internet.

## Requisitos

- Node.js (v18+)

## Instalación

1. Clona este repositorio.
2. Instala las dependencias:

```bash
npm install
```

## Desarrollo

Para levantar el entorno local (inicia Angular en `localhost:4200` y abre la ventana de Electron con *hot-reload*):

```bash
npm run electron:start
```

## Compilación (Producción)

Para empaquetar la aplicación en un instalador nativo (`.dmg` / `.exe`):

```bash
npm run electron:pack
```

Los binarios finales se generarán en la carpeta `/release`.

## Estructura Principal

- **`/src`**: Interfaz de usuario (Angular).
- **`/electron/main.ts`**: Proceso principal de Electron, comunicación nativa (IPC) y ejecución de FFmpeg.
- **`/build/icon.png`**: Icono de la aplicación utilizado durante el empaquetado.
