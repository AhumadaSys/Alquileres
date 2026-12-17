# Gestión web de alquileres

Aplicación web para administrar el alquiler de cabañas y departamentos: llevar el calendario de cada propiedad, registrar a los inquilinos, controlar señas y saldos, evitar superposiciones de fechas y ver cuánto se recauda por mes.

Está pensada para un único administrador (una sola cuenta, protegida con usuario y contraseña) y se compone de dos partes:

- **`backend_casita`**: API REST con Node.js, Express y SQLite.
- **`frontend_casita`**: interfaz web con React y Vite.

---

## Índice

1. [Funcionalidades](#funcionalidades)
2. [Reglas de negocio](#reglas-de-negocio)
3. [Tecnologías](#tecnologías)
4. [Estructura del proyecto](#estructura-del-proyecto)
5. [Requisitos](#requisitos)
6. [Instalación y primer uso](#instalación-y-primer-uso)
7. [Guía de uso](#guía-de-uso)
8. [Variables de entorno](#variables-de-entorno)
9. [Usuario y contraseña](#usuario-y-contraseña)
10. [API](#api)
11. [Modelo de datos](#modelo-de-datos)
12. [Copias de seguridad](#copias-de-seguridad)
13. [Puesta en producción](#puesta-en-producción)
14. [Solución de problemas](#solución-de-problemas)
15. [Notas de seguridad](#notas-de-seguridad)
16. [Limitaciones conocidas](#limitaciones-conocidas)

---

## Funcionalidades

- **Acceso protegido**: inicio de sesión con usuario y contraseña. La sesión dura 8 horas.
- **Propiedades**: alta, edición y baja de cabañas o departamentos, cada uno con nombre, capacidad de personas y descripción. Se pueden agregar o eliminar en cualquier momento, sin límite fijo.
- **Inquilinos**: nombre, apellido, uno o más teléfonos (hasta 5), calificación (`Mala`, `Buena`, `Excelente`, `Revisión`) y una nota opcional. Con búsqueda por nombre, apellido o teléfono.
- **Calendario por propiedad**: vista mensual donde se ve de un vistazo qué días están ocupados y cuáles libres, incluyendo los días de recambio (sale uno y entra otro).
- **Alquileres**: registrar, modificar y eliminar. Al crear se elige un inquilino ya registrado o se crea uno nuevo en el mismo formulario. Verifica la disponibilidad en vivo, valida la capacidad de la propiedad y calcula el saldo pendiente.
- **Estadísticas**: ingresos por mes y por noche, para cada propiedad y en general, con noches ocupadas, ocupación y promedio por noche.
- **Configuración**: cambio de usuario y contraseña desde la propia aplicación.

---

## Reglas de negocio

| Regla | Detalle |
|---|---|
| Horarios | Ingreso a las **12:00** y egreso a las **10:00**. Si solo se indica la fecha, se usan esas horas. También se puede indicar una hora distinta (por ejemplo, un ingreso temprano). |
| Recambio el mismo día | Un alquiler que termina el día 5 a las 10:00 y otro que empieza el día 5 a las 12:00 **no se superponen**. Se comparan fecha y hora exactas. |
| Superposiciones | No se puede registrar ni modificar un alquiler si pisa fechas de otro en la misma propiedad. La API responde con el detalle de los alquileres en conflicto. |
| Capacidad | La cantidad de personas de un alquiler no puede superar la capacidad de la propiedad. La cantidad de personas se define en cada alquiler (no en el inquilino), porque cambia de una estadía a otra. |
| Importes | Se carga el precio total y, opcionalmente, la seña. El **saldo** (lo que falta cobrar) se calcula automáticamente y no se guarda. La seña no puede superar el total. |
| Calificación | Todo inquilino nuevo queda en `Buena` por defecto, salvo que se indique otra. |
| Bajas protegidas | No se puede eliminar una propiedad ni un inquilino que tenga alquileres registrados. Primero hay que eliminar esos alquileres. |
| Nombres de propiedad | No puede haber dos propiedades con el mismo nombre (sin distinguir mayúsculas). |

---

## Tecnologías

**Backend**: Node.js (módulos ES), Express, SQLite (`better-sqlite3`), JSON Web Tokens en cookie `httpOnly` (`jsonwebtoken`), `bcryptjs`, `cookie-parser`, `cors`, `express-rate-limit`.

**Frontend**: React, Vite, React Router y CSS plano (sin librerías de componentes).

---

## Estructura del proyecto

```
Casita/
├── README.md
├── backend_casita/
│   ├── package.json
│   ├── .env                      # configuración local (no se sube al repositorio)
│   ├── data/                     # base de datos SQLite (se crea sola)
│   └── src/
│       ├── server.js             # arranque del servidor
│       ├── app.js                # configuración de Express y rutas
│       ├── config.js             # lectura de variables de entorno
│       ├── db.js                 # conexión, tablas y migraciones
│       ├── middlewares/
│       │   ├── auth.js           # exige sesión iniciada
│       │   └── validar.js        # validación de los datos recibidos
│       └── routers/
│           ├── auth.js           # login, logout y cambio de credenciales
│           ├── inquilinos.js
│           ├── propiedades.js
│           ├── alquileres.js     # incluye disponibilidad y calendario
│           └── estadisticas.js
└── frontend_casita/
    ├── index.html
    ├── vite.config.js            # incluye el proxy de /api hacia el backend
    └── src/
        ├── main.jsx
        ├── App.jsx               # rutas de la aplicación
        ├── api/                  # una función por endpoint
        ├── components/           # Layout, modales, formularios, calendario, gráfico
        ├── context/              # sesión (AuthContext, AuthProvider, useAuth)
        ├── pages/                # Login, Calendario, Propiedades, Inquilinos,
        │                         # Estadisticas, Configuracion
        ├── styles/global.css
        └── utils/                # fechas, colores y calificaciones
```

---

## Requisitos

- **Node.js 20.6 o superior** (desarrollado y probado con Node 22). Se usan `--env-file` y `--watch`, que vienen incluidos en Node.
- **npm** (viene con Node.js).
- Un navegador moderno.

`better-sqlite3` descarga un binario precompilado para las versiones LTS de Node. Si tu entorno no lo encuentra, intenta compilarlo y necesitás herramientas de compilación (en Ubuntu/Debian: `sudo apt install build-essential python3`).

---

## Instalación y primer uso

### 1. Obtener el proyecto

```bash
git clone <URL-DEL-REPOSITORIO> Casita
cd Casita
```

### 2. Backend

```bash
cd backend_casita
npm install
```

Creá el archivo `.env` (ver [Variables de entorno](#variables-de-entorno)). Para generar los valores:

```bash
# Secreto para firmar las sesiones
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"

# Hash de tu contraseña (reemplazá TU_CONTRASEÑA por la que quieras usar)
node -e "console.log(require('bcryptjs').hashSync('TU_CONTRASEÑA', 10))"
```

Ejemplo de `.env`:

```env
PORT=3000
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173
JWT_SECRET=pegá_acá_el_secreto_generado
ADMIN_USER=admin
ADMIN_PASSWORD_HASH='pegá_acá_el_hash_generado'
```

> El hash va entre comillas simples porque contiene el símbolo `$`.

Scripts de `package.json` esperados:

```json
"scripts": {
  "dev": "node --env-file=.env --watch src/server.js",
  "start": "node --env-file=.env src/server.js"
}
```

Y asegurate de tener `"type": "module"` en el mismo archivo.

Iniciá el servidor:

```bash
npm run dev
```

Tiene que mostrar `Servidor corriendo en http://localhost:3000`. La base de datos se crea sola en `data/alquileres.db` la primera vez.

### 3. Frontend

En otra terminal:

```bash
cd frontend_casita
npm install
npm run dev
```

Abrí **http://localhost:5173**. El frontend envía las llamadas a `/api/...` y Vite las reenvía al backend en el puerto 3000 (configurado en `vite.config.js`), por lo que el navegador siempre habla con un único origen y la cookie de sesión funciona sin configuración extra.

---
Si va lento al usar en otros dispositivos (por ejemplo al conectarte desde el celu)
```bash
cd frontend_casita
npm run build
npm run preview
```

Y abrí http://192.168.100.80:4173. 
### 4. Primer ingreso

Ingresá con el `ADMIN_USER` del `.env` y la contraseña con la que generaste el hash. Desde ese momento, el usuario y la contraseña quedan guardados en la base de datos y se administran desde la pantalla **Configuración** (ver [Usuario y contraseña](#usuario-y-contraseña)).

### 5. Carga inicial recomendada

1. **Propiedades**: cargá tus cabañas o departamentos.
2. **Calendario**: registrá los alquileres. Si el inquilino no existe, lo creás desde el mismo formulario.

---

## Guía de uso

### Calendario

- Arriba hay una pestaña por propiedad. Elegí cuál querés ver.
- Con `‹` y `›` cambiás de mes y con **Hoy** volvés al actual.
- Cada día se divide en diagonal: la mitad superior izquierda representa la **mañana** (el huésped que sale hasta las 10:00) y la inferior derecha la **tarde** (el que entra desde las 12:00). Blanco es libre. Cada alquiler tiene su propio color y muestra el apellido del inquilino.
- **Clic en un día libre**: abre el formulario de nuevo alquiler con ese día como ingreso.
- **Clic en un día ocupado**: abre ese alquiler para editarlo.
- Debajo del calendario hay una lista de los alquileres del período con fechas, personas, total, seña y saldo, con botones para editar y eliminar.

### Nuevo alquiler

1. Elegí la propiedad.
2. Elegí el inquilino: **Ya registrado** (con filtro por nombre, apellido o teléfono) o **Nuevo** (nombre, apellido y teléfono; se guarda con calificación `Buena`, y podés completar el resto después desde Inquilinos).
3. Indicá la cantidad de personas (el máximo depende de la propiedad).
4. Elegí fechas y horas de ingreso y egreso. Mientras las completás, la aplicación muestra si la propiedad está disponible, cuántas noches son y, si hay conflicto, con qué alquiler se superpone.
5. Cargá el precio total y la seña. El saldo se calcula solo.
6. Agregá una descripción si querés (opcional) y registrá el alquiler.

### Propiedades

Tarjetas con nombre, capacidad y descripción. Desde ahí se crean, editan y eliminan. Una propiedad con alquileres registrados no se puede eliminar.

### Inquilinos

Tabla con búsqueda. Cada inquilino puede tener varios teléfonos, una calificación con color (`Mala` rojo, `Buena` azul, `Excelente` verde, `Revisión` amarillo) y una nota opcional. Al editar solo se envían los campos que cambiaron.

### Estadísticas

- Selector de año y pestañas: **General** más una por propiedad.
- Muestra ingresos del año, noches ocupadas, alquileres, promedio por noche y ocupación anual, un gráfico de ingresos por mes y una tabla mensual con totales.
- En la vista **General** la tabla incluye una columna por propiedad con su aporte a cada mes.

Cómo se calculan:

- Los ingresos se **reparten por noche**: un alquiler que cruza de un mes a otro se divide en proporción a las noches de cada mes. Por ejemplo, 4 noches por $400.000 del 30/12 al 3/1 son $200.000 en diciembre y $200.000 en enero.
- Se usa el **precio total** del alquiler (no solo lo cobrado en señas).
- Cada noche cuenta en el día en que empieza: la del día de ingreso cuenta, la del día de egreso no.
- Un alquiler se cuenta en cada mes en que tiene al menos una noche, y una sola vez en el total anual.
- **Ocupación** = noches ocupadas ÷ noches disponibles (en la vista general, entre todas las propiedades).

### Configuración

Permite cambiar el usuario, la contraseña o ambos. Siempre pide la contraseña actual.

---

## Variables de entorno

Se definen en `backend_casita/.env`.

| Variable | Obligatoria | Descripción |
|---|---|---|
| `JWT_SECRET` | Sí | Secreto para firmar las sesiones. Usá un valor largo y aleatorio. |
| `ADMIN_USER` | Primera vez | Usuario inicial. Solo se usa para crear la cuenta cuando la base está vacía y para recuperar el acceso. |
| `ADMIN_PASSWORD_HASH` | Primera vez | Hash bcrypt de la contraseña inicial. Mismo uso que `ADMIN_USER`. |
| `PORT` | No | Puerto del backend. Por defecto `3000`. |
| `CORS_ORIGIN` | No | Origen permitido por CORS. Por defecto `http://localhost:5173`. Solo importa si el frontend se sirve desde un origen distinto al del backend. |
| `NODE_ENV` | No | Usá `development` en desarrollo y `production` en producción (en producción la cookie de sesión solo viaja por HTTPS). |
| `DB_PATH` | No | Ruta de la base de datos. Por defecto `./data/alquileres.db`. |

---

## Usuario y contraseña

La primera vez que arranca el backend, crea la cuenta con `ADMIN_USER` y `ADMIN_PASSWORD_HASH`. A partir de ahí manda la base de datos: cambiar esas variables del `.env` **no** modifica la cuenta existente.

**Para cambiarlos**: pantalla **Configuración**. Al cambiar el usuario o la contraseña se cierran todas las demás sesiones abiertas (la actual se mantiene). La contraseña debe tener entre 8 y 72 caracteres; el usuario entre 3 y 50 (letras, números, punto, guion, guion bajo o `@`).

**Si olvidaste la contraseña**: con el backend detenido, desde `backend_casita`:

```bash
node --input-type=module -e "import D from 'better-sqlite3'; new D('./data/alquileres.db').exec('DELETE FROM administrador')"
```

Al volver a arrancar, la cuenta se recrea con `ADMIN_USER` y `ADMIN_PASSWORD_HASH` del `.env`. Por eso conviene **no borrar esas dos variables**. Si necesitás un hash nuevo, generalo con el comando de la sección de instalación.

---

## API

Todas las rutas devuelven JSON y, salvo `login` y `logout`, requieren una sesión iniciada (cookie `token`). En Postman, la cookie se guarda sola después de hacer login. Los errores tienen la forma `{ "error": "mensaje", "detalles": [...] }`.

Códigos habituales: `400` datos inválidos, `401` sin sesión, `403` contraseña actual incorrecta, `404` no encontrado, `409` conflicto (nombre repetido, fechas superpuestas, elemento con alquileres), `429` demasiados intentos de login.

### Autenticación

| Método | Ruta | Descripción |
|---|---|---|
| `POST` | `/api/auth/login` | Inicia sesión. Body: `{ "usuario", "password" }`. |
| `POST` | `/api/auth/logout` | Cierra la sesión. |
| `GET` | `/api/auth/me` | Devuelve el usuario de la sesión actual. |
| `PATCH` | `/api/auth/credenciales` | Cambia usuario y/o contraseña. Body: `{ "password_actual", "usuario_nuevo"?, "password_nueva"? }`. |

### Propiedades

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/api/propiedades` | Lista. |
| `GET` | `/api/propiedades/:id` | Detalle. |
| `POST` | `/api/propiedades` | Crea. Body: `{ "nombre", "capacidad", "descripcion" }`. |
| `PATCH` | `/api/propiedades/:id` | Modifica solo los campos enviados. |
| `DELETE` | `/api/propiedades/:id` | Elimina (`409` si tiene alquileres). |

### Inquilinos

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/api/inquilinos?q=texto` | Lista; `q` busca por nombre, apellido o teléfono. |
| `GET` | `/api/inquilinos/:id` | Detalle. |
| `POST` | `/api/inquilinos` | Crea. |
| `PATCH` | `/api/inquilinos/:id` | Modifica solo los campos enviados. Si se envía `telefonos`, reemplaza la lista completa. |
| `DELETE` | `/api/inquilinos/:id` | Elimina (`409` si tiene alquileres). |

Ejemplo de alta:

```json
{
  "nombre": "Juan",
  "apellido": "Pérez",
  "telefonos": ["3515551234", "351 555-9876"],
  "calificacion": "Excelente",
  "nota": "Paga siempre a tiempo"
}
```

`calificacion` (por defecto `Buena`) y `nota` son opcionales. `telefonos` necesita al menos uno.

### Alquileres

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/api/alquileres` | Lista. Filtros opcionales: `propiedad_id`, `inquilino_id`, `desde` y `hasta` (formato `YYYY-MM-DD`, devuelve los que tocan ese rango). |
| `GET` | `/api/alquileres/disponibilidad` | Verifica fechas. Parámetros: `propiedad_id`, `fecha_ingreso`, `fecha_egreso` y opcional `excluir_id`. Responde `{ disponible, conflictos }`. |
| `GET` | `/api/alquileres/:id` | Detalle. |
| `POST` | `/api/alquileres` | Crea (verifica capacidad y superposición). |
| `PATCH` | `/api/alquileres/:id` | Modifica solo los campos enviados y vuelve a validar todo. |
| `DELETE` | `/api/alquileres/:id` | Elimina. |

Ejemplo de alta:

```json
{
  "propiedad_id": 1,
  "inquilino_id": 1,
  "cantidad_personas": 4,
  "descripcion": "Fin de año",
  "precio_total": 300000,
  "sena": 100000,
  "fecha_ingreso": "2026-12-28",
  "fecha_egreso": "2027-01-02"
}
```

Las fechas aceptan `YYYY-MM-DD` (se aplican las horas por defecto, 12:00 y 10:00) o `YYYY-MM-DDTHH:MM`. La respuesta incluye el `saldo` y los nombres de propiedad e inquilino.

### Estadísticas

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/api/estadisticas?anio=2026` | Resumen mensual por propiedad y general (ingresos, noches, alquileres, promedio por noche y ocupación). Sin `anio` usa el año actual. |

### Otros

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/` | Estado del servidor (no requiere sesión). |

---

## Modelo de datos

Base SQLite con claves foráneas activadas.

| Tabla | Contenido |
|---|---|
| `administrador` | Una sola fila: usuario, hash de la contraseña y versión de sesión. |
| `propiedades` | `nombre` (único), `capacidad`, `descripcion`. |
| `inquilinos` | `nombre`, `apellido`, `nota`, `calificacion`. |
| `inquilino_telefonos` | Teléfonos de cada inquilino (se borran junto con él). |
| `alquileres` | Propiedad, inquilino, cantidad de personas, descripción, `precio_total`, `sena`, `fecha_ingreso`, `fecha_egreso`. Las claves hacia propiedades e inquilinos impiden borrarlos mientras tengan alquileres. |

Las fechas se guardan como texto `YYYY-MM-DDTHH:MM` en hora local, sin zona horaria.

---

## Copias de seguridad

Todos los datos están en el archivo `backend_casita/data/alquileres.db` (y, mientras el servidor está en marcha, los auxiliares `alquileres.db-wal` y `alquileres.db-shm`). Para respaldar:

- Lo más simple es **detener el servidor** y copiar la carpeta `data/`.
- Con el servidor en marcha, usá el comando de SQLite `VACUUM INTO` o la utilidad `sqlite3 data/alquileres.db ".backup copia.db"`, que generan una copia consistente.

Guardá copias en otro disco o en la nube, y probá restaurarlas de vez en cuando.

---

## Puesta en producción

El backend **no sirve el frontend**. Para publicarlo:

1. En `frontend_casita`: `npm run build`. Genera la carpeta `dist/` con los archivos estáticos.
2. Servir `dist/` con un servidor web (por ejemplo nginx o Caddy) que además reenvíe las rutas `/api` al backend, de modo que ambos queden bajo el mismo dominio.
3. Usar **HTTPS**. Con `NODE_ENV=production` la cookie de sesión se marca como `secure` y el navegador no la guarda por HTTP.
4. Si el backend queda detrás de un proxy, agregá `app.set("trust proxy", 1);` en `src/app.js` para que el límite de intentos de login identifique bien cada IP.
5. Ejecutar el backend con un gestor de procesos (por ejemplo `pm2` o un servicio de `systemd`) usando `npm start`.
6. Definir un `JWT_SECRET` propio y largo, distinto del de desarrollo.

---

## Solución de problemas

| Síntoma | Causa probable y solución |
|---|---|
| `ERR_MODULE_NOT_FOUND` al arrancar el backend | Falta un archivo o está en otra carpeta. Revisá que la estructura coincida con la de este README (`app.js` y `server.js` dentro de `src/`). |
| `Falta la variable de entorno JWT_SECRET` | No existe el `.env` o está en otra carpeta. Tiene que estar en `backend_casita/`, y el script debe usar `--env-file=.env`. |
| `Faltan ADMIN_USER y ADMIN_PASSWORD_HASH...` | Es el primer arranque con la base vacía y el `.env` no tiene esas variables. |
| El login responde bien pero la sesión no se mantiene | Con `NODE_ENV=production` sobre HTTP la cookie no se guarda. En desarrollo usá `NODE_ENV=development`. |
| `429` al iniciar sesión | Se superaron 10 intentos en 15 minutos. Esperá o reiniciá el backend. |
| El frontend muestra "No se pudo conectar con el servidor" | El backend no está corriendo o no está en el puerto 3000. |
| `NOT NULL constraint failed: inquilinos.cantidad_personas` | Base creada con una versión anterior. Reiniciá el backend con el `db.js` actual: elimina esa columna automáticamente. |
| `Sesión inválida o expirada` | La sesión venció (8 horas) o se cambió el usuario o la contraseña desde otro lugar. Volvé a ingresar. |
| Un alquiler "no está disponible" y no sabés por qué | Mirá el detalle de `conflictos` en el mensaje, o revisá el año de las fechas (un error de tipeo puede crear una estadía de un año). |
| Falla `npm install` de `better-sqlite3` | Usá una versión LTS de Node y, si hace falta, instalá las herramientas de compilación. |

---

## Notas de seguridad

- La contraseña se guarda con **bcrypt**; nunca en texto plano.
- La sesión es un **JWT en cookie `httpOnly`** (no accesible desde JavaScript) con `sameSite=lax`.
- Cambiar el usuario o la contraseña **invalida las sesiones anteriores**.
- El login y el cambio de credenciales tienen **límite de intentos** (10 cada 15 minutos por IP, contados en memoria).
- Las consultas a la base usan parámetros, no concatenan datos del usuario.
- **No subas al repositorio** el archivo `.env` ni la carpeta `data/`. Se recomienda este `.gitignore`:

```gitignore
node_modules/
dist/
.env
data/
```

---

## Limitaciones conocidas

- Hay **un único usuario administrador**; no hay roles ni múltiples cuentas.
- Los importes se muestran en **pesos argentinos** (formato `es-AR`).
- Las estadísticas usan el precio total de cada alquiler; todavía no separan lo efectivamente cobrado (señas) de lo pendiente.
- Las fechas no manejan zonas horarias: se interpretan siempre en hora local.
- El contador de intentos de login vive en memoria y se reinicia al reiniciar el servidor.
