# Prueba Técnica – Catálogo de Productos UPC

Las instrucciones completas están en **`PruebaTecnica_Productos_UPC.pdf`**. Este README solo explica cómo levantar la base de datos.

## Contenido del paquete

| Archivo | Descripción |
|---|---|
| `PruebaTecnica_Productos_UPC.pdf` | Instrucciones, historias de usuario y criterios de evaluación |
| `data/productos.csv` | Datos para la carga inicial |
| `docker-compose.yml` | PostgreSQL 16 listo para usar |
| `.env.example` | Variables de entorno de referencia |

## Levantar PostgreSQL

```bash
cp .env.example .env
docker compose up -d
docker compose ps          # el servicio "db" debe aparecer como (healthy)
```

Probar la conexión:

```bash
docker exec -it prueba-upc-db psql -U prueba -d productos_upc -c "select 1"
```

Cadena de conexión: `postgresql://prueba:prueba123@localhost:5432/productos_upc`

Dentro del contenedor, el CSV está disponible en `/data/productos.csv` (solo lectura).

### Opcional: Adminer (cliente web)

```bash
docker compose --profile tools up -d
```

Abre http://localhost:8080. Usa el sistema PostgreSQL, el servidor `db`, el usuario `prueba`, la contraseña `prueba123` y la base `productos_upc`.

### Reiniciar desde cero

```bash
docker compose down -v     # elimina el contenedor y los datos
```

> Puedes copiar este `docker-compose.yml` a tu repositorio y extenderlo.

---

## Cómo iniciar la app

Requisitos: Node.js 20 LTS o superior, npm y Docker. Puertos libres: 5432 (PostgreSQL), 3000 (API) y 3001 (Front).

### 1. Base de datos

Desde la raíz del repositorio:

```bash
cp -n .env.example .env    # solo si aún no existe el .env
docker compose up -d
docker compose ps          # el servicio "db" debe aparecer como (healthy)
```

### 2. API (NestJS) — http://localhost:3000

```bash
cd apps/api
npm install
npm run db:setup           # aplica las migraciones y ejecuta la carga inicial del CSV
npm run start:dev
```

`npm run db:setup` se puede ejecutar varias veces: no duplica información. Al terminar imprime un resumen con las categorías, subcategorías y productos cargados, los usuarios creados y las filas del CSV marcadas como incorrectas (estas quedan registradas en la tabla `product_import` con su motivo).

Otros comandos útiles:

| Comando | Qué hace |
|---|---|
| `npm run migration:run` | Aplica solo las migraciones pendientes |
| `npm run load` | Ejecuta solo la carga inicial |
| `npm run migration:revert` | Revierte la última migración |
| `npm test` | Pruebas unitarias |

### 3. Front (Next.js) — http://localhost:3001

En otra terminal:

```bash
cd apps/web
npm install
npm run dev
```

La configuración del Front está en `apps/web/.env` (`NEXT_PUBLIC_API_URL` y `NEXT_PUBLIC_JWT_SECRET`). El secreto debe ser igual al `JWT_SECRET` del `.env` de la raíz.

### Credenciales de prueba

| Usuario | Contraseña | Rol | Permisos |
|---|---|---|---|
| `admin@prueba.local` | `Admin123!` | admin | Consultar, crear, editar y eliminar |
| `manager@prueba.local` | `Manager123!` | manager | Solo consultar |

### Ejemplo de login

```bash
curl -H "X-Jwt-Secret: cambia-este-secreto" \
  "http://localhost:3000/auth/login?username=admin@prueba.local&password=Admin123!"
# → { "accessToken": "eyJhbGciOiJIUzI1NiIs..." }

curl -H "X-Jwt-Secret: cambia-este-secreto" \
  -H "Authorization: Bearer <accessToken>" \
  http://localhost:3000/products
```
