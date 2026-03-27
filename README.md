# La Flama — Restaurante Mexicano

Landing page completa con sistema de reservaciones para **La Flama**, restaurante mexicano ubicado en la Roma Norte, CDMX.

## Stack

| Capa | Tecnología |
|------|-----------|
| Servidor | Node.js + Express |
| Base de datos | PostgreSQL (`pg`) |
| Email | Nodemailer |
| Sesiones | express-session |
| Config | dotenv |
| Frontend | HTML + Tailwind CSS (CDN) + Flowbite (CDN) + Vanilla JS |
| Deploy | Railway |

## Funcionalidades

- **Landing page** con navbar fijo, hero con parallax, menú destacado, historia del restaurante, testimonios, formulario de reservación y footer.
- **Reservaciones** guardadas en PostgreSQL con validación en frontend y backend.
- **Confirmación por email** al cliente y al restaurante con Nodemailer.
- **Panel de administración** en `/admin` protegido con contraseña:
  - Estadísticas generales (total, pendientes, confirmadas, personas).
  - Tabla paginada de reservaciones.
  - Búsqueda por nombre, email o teléfono.
  - Filtros por fecha y estado.
  - Cambio de estado inline (pendiente / confirmada / cancelada).
  - Eliminación con confirmación.
- Animaciones suaves al hacer scroll con IntersectionObserver.
- 100% responsive (mobile-first).

## Instalación local

### Requisitos

- Node.js 18+
- PostgreSQL 14+

### Pasos

```bash
# 1. Clona el repositorio
git clone https://github.com/tu-usuario/la-flama.git
cd la-flama

# 2. Instala dependencias
npm install

# 3. Configura las variables de entorno
cp .env.example .env
# Edita .env con tus credenciales

# 4. Crea la base de datos en PostgreSQL
createdb laflama
# (la tabla se crea automáticamente al iniciar el servidor)

# 5. Inicia el servidor
npm run dev        # desarrollo (nodemon)
npm start          # producción
```

Abre [http://localhost:3000](http://localhost:3000) en tu navegador.
Panel de administración: [http://localhost:3000/admin](http://localhost:3000/admin)

### Configuración de Gmail (Nodemailer)

1. Ve a tu cuenta de Google → **Seguridad**.
2. Activa la **verificación en dos pasos**.
3. Genera una **contraseña de aplicación** (Seguridad → Contraseñas de app).
4. Usa esa contraseña en `EMAIL_PASS` dentro de `.env`.

## Deploy en Railway

### 1. Prepara el repositorio

```bash
git init
git add .
git commit -m "Initial commit"
```

### 2. Crea el proyecto en Railway

1. Ve a [railway.app](https://railway.app) e inicia sesión.
2. Haz clic en **New Project → Deploy from GitHub repo**.
3. Selecciona tu repositorio.

### 3. Agrega PostgreSQL

1. En tu proyecto de Railway, haz clic en **+ New → Database → PostgreSQL**.
2. Railway inyectará automáticamente `DATABASE_URL` en las variables de entorno.

### 4. Configura las variables de entorno

En Railway → tu servicio → **Variables**, agrega:

```
NODE_ENV=production
EMAIL_SERVICE=gmail
EMAIL_USER=tucorreo@gmail.com
EMAIL_PASS=tu_contraseña_de_app
RESTAURANT_EMAIL=reservaciones@laflama.mx
ADMIN_PASSWORD=contraseña_segura
SESSION_SECRET=clave_larga_y_aleatoria
```

> `PORT` y `DATABASE_URL` los inyecta Railway automáticamente.

### 5. Deploy

Railway desplegará automáticamente al hacer push a `main`. Cada commit en `main` activa un nuevo deploy.

## Estructura del proyecto

```
landing-restaurante/
├── public/
│   ├── index.html        # Landing page
│   ├── admin.html        # Panel de administración
│   └── js/
│       ├── main.js       # Lógica del frontend (landing)
│       └── admin.js      # Lógica del panel admin
├── server.js             # Servidor Express + API + BD
├── package.json
├── .env.example
├── .gitignore
└── README.md
```

## API Endpoints

| Método | Ruta | Descripción |
|--------|------|-------------|
| `POST` | `/api/reservaciones` | Crear reservación |
| `POST` | `/api/admin/login` | Iniciar sesión admin |
| `POST` | `/api/admin/logout` | Cerrar sesión admin |
| `GET` | `/api/admin/reservaciones` | Listar reservaciones (requiere sesión) |
| `PATCH` | `/api/admin/reservaciones/:id/estado` | Actualizar estado (requiere sesión) |
| `DELETE` | `/api/admin/reservaciones/:id` | Eliminar reservación (requiere sesión) |

## Licencia

MIT
