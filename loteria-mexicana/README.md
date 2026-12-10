# ⚪ Lotería Pokémon

Una lotería al estilo mexicano con 54 cartas Pokémon. Se juega en salas de **1 a 5 entrenadores** o en una batalla directa contra el **Entrenador CPU**.

Entras solo con tu nombre de entrenador. Después creas una sala o te unes con un código de 6 caracteres, y el anfitrión inicia la partida. Todo se actualiza en tiempo real con **Long Polling**, sin recargar la página.

- **Cliente:** React 19 + Vite + TailwindCSS v4 + React Router (`client/`)
- **Servidor:** Node.js + Express 5, API REST en memoria con JWT (`server/`)

> Proyecto escolar sin fines comerciales. Pokémon es marca de Nintendo / Game Freak / The Pokémon Company. Las cartas son ilustraciones propias hechas con emoji y colores por tipo; no usan arte oficial.

## Cómo ejecutarlo

Requisito: Node.js 20 o superior.

```bash
npm run install:all   # instala raíz, server y client
npm run dev           # API en :3001 y cliente en http://localhost:5173
```

Para producción: `npm run build` y luego `npm start` (Express sirve el cliente compilado en http://localhost:3001).

Para probar con varios entrenadores en una sola computadora, abre ventanas de incógnito o navegadores distintos: cada una guarda su propio token.

Variables opcionales:

| Variable | Valor por defecto | Para qué sirve |
|---|---|---|
| `PORT` | `3001` | Puerto del servidor |
| `CALL_INTERVAL_MS` | `6000` | Cada cuánto el cantador canta una carta (da tiempo a leer el verso) |
| `JWT_SECRET` | aleatorio en cada arranque | Clave para firmar los tokens |

## Flujo

1. **Entrada** (`/entrar`): pides el nombre de entrenador (2 a 32 caracteres) → `POST /api/auth/guest` → se guardan el JWT y el usuario.
2. **Inicio** (`/inicio`): tienes tres caminos.
   - **Crear sala** (`mode: "pvp"`): eliges máximo de jugadores, patrón y victoria automática.
   - **Batalla contra CPU** (`mode: "pve"`): arranca de inmediato contra el Entrenador CPU.
   - **Unirse con código.**
3. **Sala de espera** (`/partida/:id`, `status: "waiting"`):
   - código para copiar o compartir y contador `playerCount/maxPlayers`;
   - lista de entrenadores en vivo (con el badge `🤖 CPU` si está el bot);
   - galería de las 15 PokéTablas, con las ocupadas bloqueadas;
   - el anfitrión puede **agregar o quitar al Entrenador CPU** e **iniciar la partida**.
4. **Juego** (`playing`):
   - el cantador muestra la imagen de la carta, el nombre, una etiqueta con el tipo y el **verso**, que también se lee en voz alta (`es-MX`);
   - en tu PokéTabla 4x4, cada Pokémon atrapado recibe una **Pokébola**;
   - los rivales se ven con su progreso;
   - con `autoWin` la victoria se valida sola; si no, se pulsa **¡POKÉLOTERÍA!**.
5. **Fin** (`finished` o `cancelled`): un modal muestra al ganador y el patrón ganador.

Nombres, versos, tipos, colores e imágenes **vienen de la API** (`/api/cards`, `/api/boards`, `game.currentCard`); el frontend no tiene ninguno escrito en el código.

## API

Todas las rutas bajo `/api` excepto `POST /api/auth/guest` requieren `Authorization: Bearer <jwt>`. Las rutas de partida responden `{ game }`.

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/auth/guest` | `{ nombre }` → `{ token, user: { id, username } }` |
| GET | `/api/auth/me` | Usuario del token |
| POST | `/api/auth/logout` | Revoca el token y saca al entrenador de su sala |
| GET | `/api/cards` | 54 cartas `{ id, nombre, verso, tipo, slug, emoji, color, imagen_url }` (de #1 Pikachu a #54 Pokébola) |
| GET | `/api/boards` | 15 tablas `{ id, nombre: "PokéTabla #N", matrix[4][4] }`; cada celda es `{ id, nombre, tipo, emoji, color, imagen_url }` |
| GET | `/cards/:slug.svg` | Imagen SVG de la carta (pública, sin token): color del tipo, marca de agua de Pokébola y badge de tipo |
| POST | `/api/game/create` | `{ mode?='pvp' \| 'pve', maxPlayers?=5, winPattern?='any', autoWin?=true, boardId? }`. Con `pve` agrega al Entrenador CPU y arranca en `playing` |
| POST | `/api/game/join` | `{ roomCode, boardId? }`. Errores: **404** el código no existe; **409** `ROOM_FULL`, `ALREADY_STARTED` o `BOARD_TAKEN` |
| GET | `/api/game/:id` | Estado actual |
| POST | `/api/game/:id/board` | `{ boardId }` cambia de PokéTabla (solo en `waiting`; 409 si está ocupada) |
| POST | `/api/game/:id/bot` | Agrega al Entrenador CPU (solo el anfitrión, en `waiting`; 409 si ya está o si la sala está llena) |
| DELETE | `/api/game/:id/bot` | Quita al Entrenador CPU (404 si no está) |
| POST | `/api/game/:id/start` | Solo el anfitrión (403 si no lo es) |
| GET | `/api/game/:id/poll?lastEventId=N` | **Long Polling** → `{ events, game, lastEventId }`, o **204** tras 20 s sin eventos |
| POST | `/api/game/:id/mark` | `{ row, col }` lanza una Pokébola (409 `NOT_CALLED` si la carta no ha salido) |
| POST | `/api/game/:id/loteria` | ¡POKÉLOTERÍA! Reclamo manual; el servidor valida el patrón |
| POST | `/api/game/:id/leave` | Sale de la sala. El anfitrión pasa al humano más antiguo; si solo queda la CPU, la partida queda `cancelled` |

### Campos del objeto `game`

- **Sala:** `id`, `roomCode`, `mode` (`pvp` o `pve`), `status`, `hostId`, `minPlayers` (1), `maxPlayers`, `playerCount`, `canStart` y `hasBot`.
- **Reglas:** `winPattern`, `autoWin`, `callIntervalMs` y `totalCards`.
- **Cartas:** `calledCards` (ids) y `currentCard`, que trae la carta completa con verso, tipo, color e `imagen_url`.
- **Jugadores:** `players[]`, cada uno con `{ userId, username, isBot, isHost, boardId, boardNombre, matrix, marked, markedCount }`.
- **Final:** `winner` (`{ userId, username, isBot, pattern, patternLabel, cells }`), `endReason` y `lastEventId`.

### Eventos del Long Polling

| Evento | Cuándo ocurre | Payload |
|---|---|---|
| `player_joined` | Alguien entra a la sala (también la CPU) | `{ userId, username, boardId, isBot }` |
| `player_left` | Alguien sale | `{ userId, username, isBot, newHostId, playerCount }` |
| `board_changed` | Alguien cambia de PokéTabla | `{ userId, username, boardId }` |
| `game_started` | Inicia la partida | `{ playerCount, startedBy }` |
| `card_called` | El cantador canta una carta | `{ cardId, nombre, verso, tipo, number }` |
| `card_marked` | Alguien lanza una Pokébola | `{ userId, username, isBot, index, cardId, nombre, markedCount }` |
| `game_won` | Alguien completa el patrón | `{ userId, username, isBot, boardId, pattern, patternLabel, cells }` |
| `deck_exhausted` | Se acaban las 54 cartas sin ganador | `{ totalCalled }` |
| `game_cancelled` | No queda ningún humano en la sala | `{ reason }` |

El hook [`useLongPolling`](client/src/hooks/useLongPolling.js) funciona así:

1. Empieza en cuanto entras a la sala, no hasta que inicia el juego.
2. Envía el `lastEventId` y, al recibir `200`, aplica `data.game` y procesa `data.events`.
3. Un `204` es el timeout normal: vuelve a preguntar de inmediato.
4. Se detiene cuando la partida termina o se cancela. Al salir de la sala o cerrar sesión, un `AbortController` cancela la petición pendiente.

## Notas

- Usuarios, sesiones y partidas viven en memoria. Si el servidor se reinicia (con un `JWT_SECRET` aleatorio), el cliente recibe 401 y vuelve a pedir el nombre.
- El Entrenador CPU marca cada carta que le toca con un retraso de 1.2 a 3.5 s y canta su victoria en cuanto completa el patrón.
