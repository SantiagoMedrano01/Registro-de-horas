# Registro de Horas (TimeTrack)

Una aplicación de escritorio construida con **Next.js** y **Electron** para llevar un registro eficiente de las horas de trabajo, integrada con **Google Sheets**.

## Características
- Interfaz moderna y minimalista.
- Registro de horas de entrada y salida.
- Sincronización automática con Google Sheets.
- Desarrollado con React, Tailwind CSS y Framer Motion.

## Configuración Local

1. Instala las dependencias:
   ```bash
   npm install
   ```

2. Configura las variables de entorno en un archivo `.env.local`:
   - Credenciales de Google API.
   - ID de la hoja de cálculo.

3. Ejecuta el entorno de desarrollo:
   ```bash
   npm run electron-dev
   ```

## Construcción (Build)

Para generar la aplicación de escritorio:
```bash
npm run dist
```
