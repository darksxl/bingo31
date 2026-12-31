# Bingo 75 – Estado del proyecto

## Estado actual
MVP funcional (build y lint en verde).

Incluye:
- Bingo clásico de 75 bolas (B 1-15, I 16-30, N 31-45, G 46-60, O 61-75), cartón 5x5 con centro `FREE`.
- Premio siempre activo: **cartón completo** (24 números). Opcionales por ronda: **línea** (filas/columnas/diagonales) y **4 esquinas**.
- Panel admin protegido por PIN (cookie httpOnly).
- Setup de ronda: nombre, premios opcionales, alta de jugadores con cantidad de cartones, generación automática de cartones únicos.
- Enlace único por jugador para compartir por WhatsApp (`/jugar/[gameId]?p=[token]`).
- Bolillero manual asistido por bolera física: tablero 1-75 clickeable, última bola, últimas 5, deshacer última, estado de ronda.
- Detección automática de ganadores (completo/línea/esquinas) y radar de cartones “cerca” de ganar.
- Vista jugador móvil: sus cartones, marcado manual por toque, toggle auto-marcar, progreso (faltan N), guardado local.
- Tablero público en vivo (`/tablero/[gameId]`) para seguimiento/proyección.
- Actualización en vivo con Supabase Realtime (tabla `games`); fallback de refresco al volver el foco.
- Estética "Nochevieja Nocturna" (tema oscuro dorado/menta) en todas las pantallas.
- Clonación de ronda (jugadores y premios, con tokens y cartones nuevos).
- Lectura de cartones del jugador vía RPC `get_player_cards` (RLS endurecido en `players`/`cards`).
- Wake Lock opcional, sonidos Web Audio con toggle, animación de bolilla/ganador e impresión/PDF de cartones.

## Stack
- Next.js 16 (App Router, TypeScript) + React 19.
- Tailwind CSS 4.
- Supabase (`@supabase/supabase-js`): Postgres + Realtime.
- Deploy previsto: Vercel (Hobby).

## Estructura esencial
```text
.
├─ .env.example                 # Plantilla de variables de entorno
├─ ESTADO.md                    # Este documento
  ├─ supabase/
  │  └─ schema.sql                # SQL re-ejecutable (tablas, RLS, Realtime y RPC get_player_cards)
  ├─ src/
  │  ├─ app/
  │  │  ├─ page.tsx               # Inicio
  │  │  ├─ layout.tsx             # Layout global (es, fuentes)
  │  │  ├─ globals.css            # Tokens Nochevieja Nocturna, animaciones y estilos de impresión
  │  │  ├─ admin/
  │  │  │  ├─ page.tsx            # Entrada admin (server): carga datos
  │  │  │  ├─ AdminClient.tsx     # UI admin (login, ronda/clonación, jugadores, bolillero, radar)
  │  │  │  ├─ actions.ts          # Server Actions admin (PIN, CRUD/clonado, marcar/deshacer, ganadores)
  │  │  │  └─ print/
  │  │  │     ├─ page.tsx         # Impresión/PDF de todos los cartones de una ronda
  │  │  │     └─ PrintButton.tsx  # Botón imprimir
  │  │  ├─ jugar/[gameId]/
  │  │  │  ├─ page.tsx            # Entrada jugador (server): RPC por token
  │  │  │  └─ PlayerView.tsx      # UI jugador (cartones, auto-marcar, wake lock, sonido, imprimir)
  │  │  └─ tablero/[gameId]/
  │  │     ├─ page.tsx            # Entrada tablero público (server)
  │  │     └─ BoardView.tsx       # UI tablero público en vivo
  │  ├─ components/
  │  │  └─ BingoCard.tsx          # Render de cartón 5x5 (tema + variantes print)
  │  └─ lib/
  │     ├─ bingo75.ts             # Generador/validación de cartones 75 bolas
  │     ├─ winCheck.ts            # Detección de premios (completo/línea/esquinas)
  │     ├─ types.ts               # Tipos (Game/Player/Card/Winner)
  │     ├─ supabase.ts            # Clientes Supabase (anon browser/servidor / admin service role)
  │     ├─ adminAuth.ts            # PIN + cookie de sesión admin
  │     ├─ useGameRealtime.ts     # Hook de suscripción realtime al juego
  │     ├─ useWakeLock.ts         # Screen Wake Lock
  │     └─ sound.ts               # Sonidos Web Audio + preferencia guardada
  ├─ package.json
  └─ next.config.ts
```

Generados (no editar / no versionar): `.next/`, `node_modules/`, `.env.local`.

## Configuración

### 1) Variables de entorno
Crear `.env.local` (o configurar en Vercel) basado en `.env.example`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://TU_PROYECTO.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=...      # Supabase > Project Settings > API > anon/public
SUPABASE_SERVICE_ROLE_KEY=...          # Supabase > Project Settings > API > service_role (SECRETA, solo servidor)
ADMIN_PIN=1234                         # PIN privado para /admin (cámbialo)
```

Notas:
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` es pública (va al navegador). `SUPABASE_SERVICE_ROLE_KEY` es secreta y solo se usa en server/actions.
- `ADMIN_PIN` define el acceso al panel admin.

### 2) Supabase
1. Crear proyecto en Supabase (plan free).
2. En SQL Editor pegar y ejecutar `supabase/schema.sql`.
3. Verificar que Realtime esté habilitado para `games` y `winners` (el SQL las agrega a la publicación).
4. Copiar URL y keys a `.env.local`.
5. Si ya se había ejecutado una versión anterior del SQL, volver a pegarlo: crea/actualiza el RLS restrictivo y la RPC `get_player_cards`.

### Vercel (plan gratuito / Hobby)
- Variables: configurar `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` y `ADMIN_PIN` en Project Settings → Environment Variables (sin `NEXT_PUBLIC_` en las secretas).
- Funciones serverless: límite de 10 s por ejecución en Hobby. Todas las actions están acotadas (máx. 200 cartones por partida, inserts en lote), sin jobs largos ni filesystem persistente.
- Conexiones: el cliente usa la API REST/Realtime de Supabase (no conexiones PG directas), compatible con el pool del plan free. Realtime free admite hasta 200 conexiones simultáneas, suficiente para uso familiar.
- Supabase free pausa el proyecto tras 7 días sin actividad; visitar la app o el dashboard antes del evento para despertarlo.
- Imágenes/fuentes: el banner usa CSS con imagen externa (sin `next/image` ni dominios extra); las fuentes principales se descargan en build con `next/font/google`.

## Uso (local)
```bash
npm install
npm run dev
```
Abrir `http://localhost:3000`.

Comandos:
- `npm run dev` – desarrollo
- `npm run lint` – lint
- `npm run build` – build de producción
- `npm run start` – servir build

## Rutas / flujo de uso
- `/` inicio.
- `/admin` panel administrador (pide PIN).
  1. Crear ronda (nombre + premios opcionales).
  2. Agregar jugadores y cantidad de cartones por jugador → “Generar cartones y enlaces”.
  3. Copiar link de cada jugador (mensaje listo para WhatsApp).
  4. Durante el juego: tocar la bola que salió en la bolera física; usar “Deshacer última” si hubo error.
  5. Ver radar/ganadores detectados y confirmar en voz alta; finalizar ronda cuando corresponda.
- `/jugar/[gameId]?p=[token]` vista del jugador (solo sus cartones). Puede marcar/desmarcar y activar auto-marcar.
- `/tablero/[gameId]` tablero público en vivo (números salidos, última bola, últimas 5, ganadores). Útil para compartir/proyectar.

## Notas técnicas
- Generación de cartones: rangos B/I/N/G/O correctos, centro FREE, 5 números por columna (4 en N), orden ascendente por columna, sin repetidos, cartones únicos por partida.
- Seguridad: RLS público solo en `games` y `winners`; `players` y `cards` no son legibles por `anon`. La vista jugador consulta la RPC `security definer` `get_player_cards(game_id, token)` con la clave anon, por lo que solo devuelve los cartones del token. Todas las escrituras van por server actions con `service_role` y validación de PIN.
- Persistencia jugador: marcas manuales y modo auto-marcar en `localStorage` (`bingo:{gameId}:{cardId}:marks`).
- Realtime: suscripción a `UPDATE` de `games` (bolillas/estado). Los ganadores se calculan al marcar bola en servidor.
- Deshacer: solo revierte la última bolilla y reconcilia ganadores.
- Límite actual: hasta 200 cartones por partida y 20 por carga (ajustable en `actions.ts`).

## Verificación realizada
- Lógica de generador/premios probada por script (50 cartones válidos/únicos; detección de completo/línea/esquinas).
- `npm run lint` OK (sin errores ni warnings).
- `npm run build` OK (rutas: `/`, `/admin` y `/admin/print` dinámicas; `/jugar/[gameId]` y `/tablero/[gameId]` con prerender parcial).
- Smoke test local: `/` y `/admin` → 200.

## Pendientes completados (antes opcionales)
- [x] Selector de "nueva ronda clonando jugadores" (`cloneRoundAction`, tokens/cartones nuevos).
- [x] RPC `get_player_cards` + RLS restrictivo en `players`/`cards` (pendiente re-ejecutar `schema.sql` en Supabase).
- [x] Wake Lock para evitar apagado de pantalla en móviles (toggle en vista jugador).
- [x] Sonido Web Audio (con toggle y preferencia guardada) y animación al salir bolilla / detectar ganador.
- [x] Impresión/PDF de cartones: botón en vista jugador y ruta `/admin/print?game=[id]` para el admin.
