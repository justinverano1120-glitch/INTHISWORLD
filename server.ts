import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';

interface ServerAvatarAppearance {
  shirtColor: number;
  pantsColor: number;
  skinColor: number;
  hairColor: number;
  hatStyle: 'cap' | 'beanie' | 'fedora' | 'spiky' | 'none';
  hasGlasses: boolean;
  hasBackpack: boolean;
}

interface ServerPlayerState {
  peerId: string;
  username: string;
  isAdmin: boolean;
  adminRole: 'jtinsullen' | 'mai' | null;
  appearance: ServerAvatarAppearance;
  avatarScale: number;
  flyMode: boolean;
  x: number;
  y: number;
  z: number;
  yaw: number;
  walking: boolean;
  inCar: boolean;
  emote: string | null;
  tahoCup: boolean;
  rifleEquipped: boolean;
}

const DAY_NIGHT_CYCLE_SEC = 600;

function computeServerRole(username: string): 'jtinsullen' | 'mai' | null {
  const upper = username.trim().toUpperCase();
  if (upper === 'JTINSULLEN') return 'jtinsullen';
  if (upper === 'MAI') return 'mai';
  return null;
}

let cycleOriginMs = Date.now();

function computeServerClockProgress(): number {
  const sec = Math.max(0, (Date.now() - cycleOriginMs) / 1000) % DAY_NIGHT_CYCLE_SEC;
  return (sec / DAY_NIGHT_CYCLE_SEC + 0.21) % 1;
}

async function startServer() {
  const app = express();
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws/multiplayer' });

  const players = new Map<string, ServerPlayerState>();
  const sockets = new Map<string, WebSocket>();
  const bannedUsernames = new Set<string>();
  let clockFreeze = false;
  let frozenProgress = 0.21;
  let nextPeerCounter = 1;

  const sendJson = (ws: WebSocket, payload: Record<string, unknown>) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  };

  const broadcast = (payload: Record<string, unknown>, excludePeerId?: string) => {
    const encoded = JSON.stringify(payload);
    sockets.forEach((client, id) => {
      if (id !== excludePeerId && client.readyState === WebSocket.OPEN) {
        client.send(encoded);
      }
    });
  };

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      world: 'INTHISWORLD-BACAO7-GLOBAL',
      players: players.size,
    });
  });

  wss.on('connection', (ws: WebSocket) => {
    let assignedPeerId = '';
    let isAlive = true;

    ws.on('pong', () => {
      isAlive = true;
    });

    ws.on('message', (rawBuf) => {
      let pkt: Record<string, unknown>;
      try {
        pkt = JSON.parse(rawBuf.toString()) as Record<string, unknown>;
      } catch {
        return;
      }
      if (!pkt || typeof pkt !== 'object') return;

      const type = pkt.type;

      if (type === 'join') {
        const rawUsername = typeof pkt.username === 'string' ? pkt.username.trim() : 'Guest';
        const username = rawUsername.slice(0, 24) || 'Guest';
        const upper = username.toUpperCase();

        if (bannedUsernames.has(upper)) {
          sendJson(ws, {
            type: 'ban',
            targetPeerId: 'pending',
            targetUsername: username,
            senderUsername: 'ADMIN',
            reason: 'You have been banned from Barangay Bacao by an Admin.',
          });
          setTimeout(() => ws.close(), 120);
          return;
        }

        if (!assignedPeerId) {
          assignedPeerId = `p-${nextPeerCounter++}-${Math.random().toString(36).slice(2, 6)}`;
        }
        const role = computeServerRole(username);
        const appearance = pkt.appearance as ServerAvatarAppearance;
        const player: ServerPlayerState = {
          peerId: assignedPeerId,
          username,
          isAdmin: role !== null,
          adminRole: role,
          appearance,
          avatarScale: 1,
          flyMode: false,
          x: -80,
          y: 0,
          z: 82.8,
          yaw: -Math.PI / 2,
          walking: false,
          inCar: false,
          emote: null,
          tahoCup: false,
          rifleEquipped: false,
        };

        sockets.set(assignedPeerId, ws);
        const existingPlayers = Array.from(players.values()).filter(
          (p) => p.peerId !== assignedPeerId
        );
        if (existingPlayers.length === 0 && !clockFreeze) {
          cycleOriginMs = Date.now();
          frozenProgress = 0.21;
        }
        players.set(assignedPeerId, player);

        const currentProgress = clockFreeze ? frozenProgress : computeServerClockProgress();
        sendJson(ws, {
          type: 'init',
          peerId: assignedPeerId,
          players: existingPlayers,
          dayNightProgress: currentProgress,
          freezeTime: clockFreeze,
        });

        broadcast({ type: 'state', player }, assignedPeerId);
        return;
      }

      if (!assignedPeerId) return;

      if (type === 'state' && pkt.player && typeof pkt.player === 'object') {
        const incoming = pkt.player as Omit<ServerPlayerState, 'peerId'>;
        const prev = players.get(assignedPeerId);
        const username = prev?.username ?? (typeof incoming.username === 'string' ? incoming.username : 'Guest');
        const role = computeServerRole(username);
        const updated: ServerPlayerState = {
          ...incoming,
          peerId: assignedPeerId,
          username,
          isAdmin: role !== null,
          adminRole: role,
        };
        players.set(assignedPeerId, updated);
        broadcast({ type: 'state', player: updated }, assignedPeerId);
        return;
      }

      if (type === 'tracer' && pkt.tracer && typeof pkt.tracer === 'object') {
        broadcast(
          {
            type: 'tracer',
            tracer: { ...(pkt.tracer as Record<string, unknown>), peerId: assignedPeerId },
          },
          assignedPeerId
        );
        return;
      }

      if (type === 'clock') {
        if (typeof pkt.dayNightProgress === 'number') {
          frozenProgress = ((pkt.dayNightProgress % 1) + 1) % 1;
          const offsetFromStart = ((frozenProgress - 0.21 + 1) % 1) * DAY_NIGHT_CYCLE_SEC * 1000;
          cycleOriginMs = Date.now() - offsetFromStart;
        }
        if (typeof pkt.freezeTime === 'boolean') {
          clockFreeze = pkt.freezeTime;
        }
        broadcast(
          {
            type: 'clock',
            dayNightProgress: frozenProgress,
            freezeTime: clockFreeze,
          },
          assignedPeerId
        );
        return;
      }

      const sender = players.get(assignedPeerId);
      const isSenderAdmin = sender?.isAdmin ?? false;

      if (type === 'announce' && isSenderAdmin) {
        broadcast(
          {
            type: 'announce',
            senderUsername: sender?.username ?? 'ADMIN',
            message: typeof pkt.message === 'string' ? pkt.message : '',
          },
          assignedPeerId
        );
        return;
      }

      if (type === 'world-event' && isSenderAdmin) {
        broadcast(
          {
            type: 'world-event',
            event: pkt.event,
            senderUsername: sender?.username ?? 'ADMIN',
          },
          assignedPeerId
        );
        return;
      }

      if (type === 'smite' && isSenderAdmin && typeof pkt.targetPeerId === 'string') {
        const targetWs = sockets.get(pkt.targetPeerId);
        if (targetWs) {
          sendJson(targetWs, {
            type: 'smite',
            targetPeerId: pkt.targetPeerId,
            senderUsername: sender?.username ?? 'ADMIN',
          });
        }
        return;
      }

      if ((type === 'kick' || type === 'ban') && isSenderAdmin && typeof pkt.targetPeerId === 'string') {
        const targetWs = sockets.get(pkt.targetPeerId);
        const targetPlayer = players.get(pkt.targetPeerId);
        const targetName =
          targetPlayer?.username ||
          (typeof pkt.targetUsername === 'string' ? pkt.targetUsername : '');
        if (type === 'ban' && targetName) {
          bannedUsernames.add(targetName.trim().toUpperCase());
        }
        const reason =
          type === 'ban'
            ? `You have been permanently banned from Barangay Bacao by Admin ${sender?.username ?? 'ADMIN'}.`
            : `You were kicked from Barangay Bacao by Admin ${sender?.username ?? 'ADMIN'}.`;
        if (targetWs) {
          sendJson(targetWs, {
            type,
            targetPeerId: pkt.targetPeerId,
            targetUsername: targetName,
            senderUsername: sender?.username ?? 'ADMIN',
            reason,
          });
          setTimeout(() => targetWs.close(), 120);
        }
        sockets.delete(pkt.targetPeerId);
        players.delete(pkt.targetPeerId);
        broadcast({ type: 'leave', peerId: pkt.targetPeerId });
      }
    });

    const pingTimer = setInterval(() => {
      if (!isAlive) {
        ws.terminate();
        return;
      }
      isAlive = false;
      if (ws.readyState === WebSocket.OPEN) {
        ws.ping();
      }
    }, 25000);

    ws.on('close', () => {
      clearInterval(pingTimer);
      if (assignedPeerId) {
        sockets.delete(assignedPeerId);
        players.delete(assignedPeerId);
        broadcast({ type: 'leave', peerId: assignedPeerId });
      }
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const rootDir = path.dirname(fileURLToPath(import.meta.url));
    const distDir = path.join(rootDir, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  server.listen(port, '0.0.0.0', () => {
    console.log(`Barangay Bacao server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
