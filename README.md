# IFIS – Gestión de Flota Interna (MVP)
**Tenaris Tamsa / Innovation (IFIS)**

Sistema de control de equipos industriales y mantenimiento.

---

## Tecnologías

| Capa | Stack |
|------|-------|
| Backend | Node.js + Express |
| Base de datos | MySQL 8 + mysql2 |
| Auth | JWT + bcryptjs |
| Frontend | HTML + CSS + JavaScript (vanilla) |

---

## Estructura del Proyecto

```
ifis-project/
├── schema.sql                    ← Script SQL completo
├── backend/
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── app.js
│       ├── server.js
│       ├── config/db.js
│       ├── controllers/
│       │   ├── auth.controller.js
│       │   ├── equipment.controller.js
│       │   └── maintenance.controller.js
│       ├── routes/
│       │   ├── auth.routes.js
│       │   ├── equipment.routes.js
│       │   └── maintenance.routes.js
│       └── middleware/
│           ├── auth.middleware.js
│           └── error.middleware.js
└── frontend/
    ├── login.html
    ├── index.html
    ├── css/styles.css
    └── js/
        ├── api.js
        ├── login.js
        └── main.js
```

---

## Instalación

### 1. Prerrequisitos
- Node.js >= 18
- MySQL >= 8

### 2. Base de datos

```sql
-- Conéctate a MySQL y ejecuta:
SOURCE /ruta/al/proyecto/schema.sql;
```

O bien copia y pega el contenido de `schema.sql` en tu cliente MySQL.

### 3. Backend

```bash
cd backend
cp .env.example .env
# Edita .env con tus credenciales (ver Variables de Entorno abajo)
npm install
npm start          # Producción
npm run dev        # Desarrollo con nodemon (recarga automática)
```

### 4. Frontend

El frontend es servido automáticamente desde el backend en `http://localhost:3000`.
- Login: `http://localhost:3000/login.html`
- Dashboard: `http://localhost:3000/index.html`

> También puedes abrir `frontend/login.html` directamente en el navegador
> (asegúrate de que el backend esté corriendo en `localhost:3000`).

---

## Variables de Entorno

Edita `backend/.env`:

| Variable | Descripción | Ejemplo |
|----------|-------------|---------|
| `PORT` | Puerto del servidor | `3000` |
| `DB_HOST` | Host MySQL | `localhost` |
| `DB_USER` | Usuario MySQL | `root` |
| `DB_PASSWORD` | Contraseña MySQL | `mysecretpw` |
| `DB_NAME` | Nombre de la BD | `ifis_db` |
| `JWT_SECRET` | Llave secreta JWT (cámbiala!) | `ifis_super_secret_key_2024` |
| `JWT_EXPIRES_IN` | Duración del token | `8h` |

**Reemplaza los placeholders:**
- `<<host>>` → tu host MySQL (normalmente `localhost`)
- `<<user>>` → tu usuario MySQL
- `<<password>>` → tu contraseña MySQL
- `<<dbname>>` → `ifis_db` (o el nombre que usaste en schema.sql)
- `<<secret>>` → una cadena aleatoria larga y segura

---

## Endpoints API

**Base URL:** `http://localhost:3000/api`

### Auth

| Método | Ruta | Body | Auth |
|--------|------|------|------|
| POST | `/auth/register` | `{ name, email, password, role? }` | No |
| POST | `/auth/login` | `{ email, password }` | No |

### Equipment

| Método | Ruta | Body | Auth |
|--------|------|------|------|
| GET | `/equipment` | — | No |
| GET | `/equipment/:id` | — | No |
| POST | `/equipment` | `{ code, type, model, area?, status?, hours_used? }` | ✅ Bearer |
| PUT | `/equipment/:id` | campos a actualizar | ✅ Bearer |
| DELETE | `/equipment/:id` | — | ✅ Bearer |

### Maintenance

| Método | Ruta | Query / Body | Auth |
|--------|------|------|------|
| GET | `/maintenance` | `?equipment_id=N` (opcional) | No |
| GET | `/maintenance/:id` | — | No |
| POST | `/maintenance` | `{ equipment_id, description, date, status?, cost? }` | ✅ Bearer |
| PUT | `/maintenance/:id` | campos a actualizar | ✅ Bearer |
| DELETE | `/maintenance/:id` | — | ✅ Bearer |

### Health

| Método | Ruta |
|--------|------|
| GET | `/health` |

---

## Formatos de Respuesta

**Success:**
```json
{ "message": "...", "data": { ... } }
```

**Error:**
```json
{
  "message": "Validation error",
  "details": ["email: valid email required", "password: min 6 characters"]
}
```

---

## Status Codes

| Code | Situación |
|------|-----------|
| 200 | OK |
| 201 | Creado |
| 400 | Validación fallida |
| 401 | Sin token / token inválido |
| 404 | Recurso no encontrado |
| 409 | Conflicto (duplicado) |
| 500 | Error interno |

---

## Seguridad JWT

- El header requerido es: `Authorization: Bearer <token>`
- El payload del token incluye `{ userId, role, iat, exp }`
- Las rutas POST/PUT/DELETE requieren token válido

---

## Enumeraciones

**equipment.status:** `active` | `maintenance` | `inactive`  
**maintenance.status:** `pending` | `in_progress` | `completed`  
**users.role:** `admin` | `operator`

---

## Guía Postman

Ver sección siguiente en este README o importar el archivo `postman_collection.json` si está disponible.

### Flujo básico:

1. **Register:** POST `/api/auth/register` con body JSON
2. **Login:** POST `/api/auth/login` → copia el `token` de la respuesta
3. **Usar token:** En Postman → Headers → `Authorization: Bearer <token_copiado>`
4. **CRUD Equipment:** GET/POST/PUT/DELETE en `/api/equipment`
5. **CRUD Maintenance:** GET/POST/PUT/DELETE en `/api/maintenance`
