# PECUS - Gestión de Finanzas Personales

PECUS es una aplicación web para el control de finanzas personales que permite registrar ingresos y egresos, organizar cuentas y categorías, subir comprobantes, definir metas de ahorro y presupuestos, y visualizar un resumen financiero en un panel de control.

## Qué problema resuelve

Ayuda a usuarios a tener visibilidad de su flujo de dinero: de dónde provienen los ingresos, en qué se gasta, cuánto se ahorra y hacia qué metas se avanza. Cada usuario gestiona su propia información de forma independiente, con autenticación por token y datos aislados por cuenta.

## Funcionalidades implementadas

- **Autenticación**: registro, inicio de sesión y consulta del perfil autenticado (Laravel Sanctum).
- **Fuentes (cuentas)**: crear, editar, consultar y eliminar cuentas, tarjetas o billeteras con saldo y moneda.
- **Categorías**: crear, editar, consultar y eliminar categorías de tipo gasto o ingreso.
- **Movimientos**: registrar, editar, consultar y eliminar movimientos de gasto, ingreso y reembolso.
- **Comprobantes**: subir imágenes o PDF, revisar datos manualmente (monto, fecha, comerciante, tipo, moneda, fuente y categoría) y confirmar para generar el movimiento asociado. No hay extracción automática de datos del archivo.
- **Dashboard**: balance general, ingresos y egresos del período, distribución por categoría, movimientos recientes, estado de metas y presupuestos, y conteo de notificaciones no leídas.
- **Metas de ahorro**: crear, editar, consultar y eliminar metas. Se auto-completan cuando el monto acumulado alcanza el objetivo.
- **Presupuestos**: crear, editar, consultar y eliminar presupuestos con seguimiento de consumo.
- **Notificaciones**: listar, consultar conteo de no leídas, marcar como leídas individualmente o todas, y eliminar.
- **Preferencias de usuario**: configuración de ajustes personales almacenados como JSON.
- **Onboarding**: flujo de configuración inicial tras el registro (fuente, categorías y preferencias) antes de acceder al dashboard.

## Funcionalidades parcialmente implementadas o pendientes

- **Comprobantes**: la subida y revisión manual funcionan, pero no existe extracción automática de datos desde el archivo subido; todos los campos se completan a mano.
- **Asistente**: existe una vista de asistente en el frontend con alcance limitado a las funcionalidades ya listadas.

No se crean usuarios, contraseñas ni registros de demostración al inicializar la base de datos.

## Tecnologías utilizadas
<!-- | Capa | Tecnología | Responsabilidad | -->
| Backend | Laravel 12 (PHP 8.2+) | API REST, autenticación, lógica de negocio, base de datos |
| Autenticación | Laravel Sanctum | Tokens de acceso stateless para el frontend |
| Base de datos | SQLite (por defecto) | Almacenamiento local de datos; configurable a MySQL/PostgreSQL |
| ORM | Eloquent | Modelos y relaciones de datos |
| Frontend | JavaScript ES6 (vanilla) | Interfaz de usuario, consumo de la API mediante Fetch API |
| Estilos | Bootstrap 5 + CSS personalizado | Diseño y componentes visuales |
| Gráficos | Chart.js | Visualización de datos en el dashboard |
| Iconos | Lucide | Iconografía de la interfaz |
| Servidor frontend | Python (`http.server`) | Servidor de archivos estáticos sin paso de compilación |

## Requisitos previos

- PHP 8.2+
- Composer
- Python 3 (para servir el frontend)
- Git
- SQLite está incluido por defecto en el archivo `.env.example`; no se requieren credenciales de base de datos para empezar.

## Instalación del backend

Desde la carpeta `Backend`:

```bash
cd Backend
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate
```

El archivo `.env.example` ya configura SQLite como conexión predeterminada:

```env
DB_CONNECTION=sqlite
DB_DATABASE=database/database.sqlite
```

No es necesario crear una base de datos externa ni definir usuario y contraseña. SQLite utiliza el archivo `database/database.sqlite` incluido en el proyecto.

Iniciar el backend:

```bash
php artisan serve
```

## Instalación del frontend

El frontend no requiere instalación de dependencias ni paso de compilación. Desde la carpeta `Frontend`:

```bash
cd Frontend
python -m http.server 8080
```

Abrir en el navegador:

- http://localhost:8080

## Ejecutar frontend y backend simultáneamente

Se necesitan dos terminales abiertas:

1. Terminal A (backend):
   ```bash
   cd Pecus/Backend
   php artisan serve
   ```
2. Terminal B (frontend):
   ```bash
   cd Pecus/Frontend
   python -m http.server 8080
   ```

Luego acceder a http://localhost:8080. El frontend consume la API a través de `FETCH_BASE_URL` definida en `api.js`.

## Flujo inicial de uso

1. Registrarse desde la pantalla de registro.
2. Completar el onboarding: crear una fuente, seleccionar categorías y guardar preferencias.
3. Al finalizar, se accede al Dashboard.
4. En Comprobantes, subir una imagen o PDF y completar los datos manualmente.
5. Confirmar el comprobante para crear el movimiento asociado.
6. Verificar el movimiento en Movimientos y el balance actualizado en el Dashboard.