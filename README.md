# Control de Mantenimientos (Ionic 7 + Angular)

App híbrida (web/Android) en Ionic Framework 7 para registrar y gestionar mantenimientos de casa, vehículos, salud personal y mascotas. Incluye autenticación local, recordatorios con notificaciones locales, adjuntos y copias de seguridad en JSON.

## Requisitos
- Node 18+ (probado con Node 22)
- Ionic CLI 7 (`npm i -g @ionic/cli`)

## Arranque rápido (web)
```bash
cd maintenance-control
npm install
npm start        # ó: ionic serve
```

## Android (Capacitor)
```bash
cd maintenance-control
npx cap sync
npx cap add android        # solo la primera vez
npx cap open android       # abre Android Studio para compilar/ejecutar
```

## Funcionalidades principales
- **Autenticación local**: registro/login con hash SHA-256 y sesión persistente en almacenamiento local.
- **Gestión de mantenimientos**: categorías casa/vehículo/salud/mascotas/personal y personalizadas, campos específicos (seguros, kilometraje, citas, etc.), estados y frecuencia.
- **Recordatorios y notificaciones**: programación local previa a la fecha indicada (habilitar en Ajustes).
- **Adjuntos**: captura o selección de fotos/documentos (Camera/Filesystem Capacitor).
- **Reportes y configuración**: costos totales, conteo por categoría, idiomas (ES/EN), backup/import JSON, categorías personalizadas.
- **Almacenamiento offline**: Ionic Storage + Capacitor Preferences.

## Estructura de navegación
- Pantalla de **login/registro**.
- Tabs:
  - **Inicio**: resumen, próximos mantenimientos y alertas.
  - **Mantenimientos**: lista filtrable, alta/edición, adjuntos y recordatorios.
  - **Reportes/Ajustes**: analíticas, copia de seguridad, categorías personalizadas, idioma y notificaciones, cierre de sesión.

## Notas
- Para notificaciones locales en Android ejecuta `npx cap sync android` y compila con Android Studio.
- Los backups se exportan/importan como JSON sin backend; se guardan únicamente en el dispositivo.
- Código central: `src/app/tab1`, `tab2`, `tab3`, y servicios en `src/app/services`.
