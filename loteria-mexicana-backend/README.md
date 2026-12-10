# Lotería Pokémon: backend

API REST con Long Polling para la Lotería Pokémon. Usa Node.js y Express 5, guarda todo en memoria y autentica con JWT.

El frontend está en otro proyecto: `../loteria-mexicana`.

## Cómo ejecutarlo

Requisito: Node.js 20 o superior.

```bash
npm install
npm run dev     # http://localhost:3000, se reinicia solo al guardar
# o
npm start
```

Para comprobar que funciona, abre `http://localhost:3000/api/health`. Debe responder `{"ok":true}`.

## Variables opcionales

| Variable | Valor por defecto | Para qué sirve |
|---|---|---|
| `PORT` | `3000` | Puerto del servidor |
| `CALL_INTERVAL_MS` | `6000` | Cada cuánto el cantador canta una carta |
| `JWT_SECRET` | aleatorio en cada arranque | Clave para firmar los tokens |
| `CLIENT_DIST` | `../loteria-mexicana/client/dist` | Carpeta del frontend compilado. Si existe, el backend también la sirve |

## Conectar el frontend

En `loteria-mexicana/client/.env`:

- **Misma PC:** deja `VITE_API_URL` comentada. El cliente usa `http://<host>:3000`.
- **Red local:** `VITE_API_URL=http://<IP_DE_ESTA_PC>:3000`

La documentación completa de rutas y eventos está en el README del frontend.

## Estructura

- `src/index.js`: arranque, CORS y rutas.
- `src/auth.js`: login de invitado y JWT.
- `src/game.js`: salas, partidas, Long Polling y Entrenador CPU.
- `src/cards.js`, `src/boards.js` y `src/patterns.js`: cartas, PokéTablas y patrones.
- `src/cardSvg.js`: genera las imágenes SVG de las cartas.
