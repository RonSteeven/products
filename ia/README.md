# Uso de inteligencia artificial

## Herramientas

- **Claude Code** (extensión de VS Code), con el modelo Claude Opus 5.5.

La IA trabajó directamente sobre el repositorio: leyó el PDF y el CSV, escribió el código, ejecutó comandos (instalación, migraciones, carga, lint, tests, build) y verificó los resultados con `curl` y con pruebas de navegador en Chrome headless. Los commits los hice yo.

## Prompts utilizados

Prompts escritos por mí, en el orden en que los envié, con un resumen breve de lo que resultó.

1. **`git config for Ronaldo Monserrate ronsml1594@gmail.com`**
   Configuró `user.name` y `user.email` de Git.

2. **`start nest and next`**
   Instaló las dependencias de `apps/api` y `apps/web` y levantó ambos servidores en modo desarrollo.

3. **`revisa el csv en data y crea un migracion de type orm que respete categoria subcategoria producto`**
   Analizó el CSV y el PDF, encontró las filas con problemas (ids y UPC duplicados, UPC inválidos, códigos en minúsculas, fechas inexistentes, columnas corridas, etc.) y creó la migración con las tablas `category`, `subcategory` y `product`. La relación SubCategoría → Categoría se garantiza en la base de datos con una llave foránea compuesta.

4. **`sí, las filas incorrectas solo marcalas como incorrectas`**
   Creó la tabla `product_import`, las entidades y la carga inicial del CSV: las 120 filas quedan registradas y las incorrectas se marcan con su motivo, sin corregirlas. Solo las válidas pasan al catálogo. La carga se puede repetir sin duplicar.

5. **`sí añade esos usuarios a la carga inicial`**
   Agregó la tabla `app_user` y la creación de `admin@prueba.local` y `manager@prueba.local` en la carga inicial.

6. **`texto plano porfa`** (enviado mientras implementaba el punto anterior)
   Cambió el almacenamiento de contraseñas de hash a texto plano, como pide el PDF.

7. **`implementa el api de autenticación`**
   Implementó `GET /auth/login`, el JWT HS256 sin expiración, los guards globales de autenticación (401) y de roles (403), y CORS abierto.

8. **`ya no quiero ver cambios de apps/api/dist en el stage`**
   Sacó `apps/api/dist` y `tsconfig.build.tsbuildinfo` del índice de Git y corrigió el `.gitignore`.

9. **`dame un mensaje commit siguiendo la sugerencia del pdf`**
   Propuso mensajes en formato Conventional Commits.

10. **`agrega pantalla de login y al entrar muestra listado de productos`**
    Creó `GET /products` y `GET /products/:id` en la API, y en el Front la pantalla de login y el listado. Ajustó los puertos a los del PDF (API 3000, Front 3001).

11. **`implementa el CRUD de productos`**
    Creó los endpoints de crear, editar y eliminar, las consultas de categorías y subcategorías, y en el Front el formulario, el detalle y la eliminación con confirmación.

12. **`agrega al final del readme como iniciar la app, tambien haz un ia.readme que tenga los prompts que escribí`**
    Agregó la sección "Cómo iniciar la app" al README y creó este archivo.

## Qué acepté, modifiqué y descarté

- **Contraseñas:** la IA propuso guardarlas con hash (`scrypt`). Lo descarté y pedí texto plano, porque el PDF exige que soporte pueda leer la contraseña desde la base de datos.
- **Filas incorrectas del CSV:** la IA propuso normalizar algunos datos (por ejemplo, `lac` → `LAC`). Pedí solo marcarlas como incorrectas, sin corregirlas.
- **UPC como texto, no numérico:** acepté la propuesta de la IA. El PDF pide un campo numérico, pero así se perderían los ceros a la izquierda (`010433218194` y `10433218194` quedarían iguales).
- **Header `X-Jwt-Secret`:** acepté que la API lo exija en cada petición pero solo lo acepte si coincide con su `JWT_SECRET`. Si firmara con cualquier secreto recibido, cualquiera podría fabricar un token de admin.
- **Eliminar productos:** se implementó el `GET /products/:id/delete` del PDF, pero el Front usa `DELETE /products/:id` con el token en el body.

IMPORTANTE: Al principio pude la carpeta dist por error en git así que algunos commits se contaminaron, después ya arreglé eso con el prompt 8
