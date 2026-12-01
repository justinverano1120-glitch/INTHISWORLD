import Peer, { type DataConnection } from 'peerjs';
import { GLOBAL_WORLD_ROOM_ID, type EmoteId } from '../data/aralin7Data';
import {
  getAdminRole,
  isAdminUsername,
  type AdminRole,
  type AvatarAppearance,
} from '../game/logic';

export interface RemotePlayerState {
  peerId: string;
  username: string;
  isAdmin: boolean;
  adminRole: AdminRole;
  appearance: AvatarAppearance;
  avatarScale: number;
  flyMode: boolean;
  x: number;
  y: number;
  z: number;
  yaw: number;
  walking: boolean;
  inCar: boolean;
  emote: EmoteId | null;
  tahoCup: boolean;
  rifleEquipped: boolean;
  lastSeenAt: number;
}

export interface NetTracerEvent {
  peerId: string;
  sx: number;
  sy: number;
  sz: number;
  ex: number;
  ey: number;
  ez: number;
}

export interface ServerAnnouncement {
  id: number;
  senderUsername: string;
  message: string;
}

type NetPacket =
  | {
      type: 'init';
      peerId: string;
      players: Array<Omit<RemotePlayerState, 'lastSeenAt'>>;
      dayNightProgress: number;
      freezeTime: boolean;
    }
  | {
      type: 'join';
      peerId: string;
      username: string;
      isAdmin: boolean;
      adminRole: AdminRole;
      appearance: AvatarAppearance;
    }
  | {
      type: 'state';
      player: Omit<RemotePlayerState, 'lastSeenAt'>;
    }
  | {
      type: 'leave';
      peerId: string;
    }
  | {
      type: 'tracer';
      tracer: NetTracerEvent;
    }
  | {
      type: 'clock';
      dayNightProgress: number;
      freezeTime: boolean;
    }
  | {
      type: 'announce';
      senderUsername: string;
      message: string;
    }
  | {
      type: 'smite';
      targetPeerId: string;
      senderUsername: string;
    }
  | {
      type: 'world-event';
      event: 'erupt' | 'attacker';
      senderUsername: string;
    }
  | {
      type: 'kick';
      targetPeerId: string;
      senderUsername: string;
      reason: string;
    }
  | {
      type: 'ban';
      targetPeerId: string;
      targetUsername: string;
      senderUsername: string;
      reason: string;
    };

export interface MultiplayerCallbacks {
  onStatusChange: (status: {
    mode: 'offline' | 'connecting' | 'host' | 'client';
    peerCount: number;
    roomCode: string;
  }) => void;
  onRemotePlayersChange: (players: RemotePlayerState[]) => void;
  onRemoteTracer: (tracer: NetTracerEvent) => void;
  onClockSync?: (dayNightProgress: number, freezeTime: boolean) => void;
  onAnnouncement?: (senderUsername: string, message: string) => void;
  onSmiteReceived?: (senderUsername: string) => void;
  onWorldEvent?: (event: 'erupt' | 'attacker', senderUsername: string) => void;
  onKickedOrBanned: (kind: 'kick' | 'ban', reason: string) => void;
}

/**
 * Authoritative WebSocket multiplayer client connecting all PC and Mobile players
 * into ONE shared Barangay Bacao global world via /ws/multiplayer, with automatic
 * reconnect and PeerJS fallback only if the WebSocket endpoint is unavailable.
 */
export class PeerMultiplayerClient {
  private ws: WebSocket | null = null;
  private wsReconnectTimer = 0;
  private wsConnectedOnce = false;
  private usePeerFallback = false;

  private peer: Peer | null = null;
  private hostConn: DataConnection | null = null;
  private clientConns = new Map<string, DataConnection>();
  private remotePlayers = new Map<string, RemotePlayerState>();
  private bannedUsernames = new Set<string>();
  private callbacks: MultiplayerCallbacks;
  private mode: 'offline' | 'connecting' | 'host' | 'client' = 'offline';

  private localPeerId = '';
  private localUsername = 'Guest';
  private localAppearance!: AvatarAppearance;
  private roomCode = GLOBAL_WORLD_ROOM_ID;
  private hostClockState: { dayNightProgress: number; freezeTime: boolean } = {
    dayNightProgress: 0.21,
    freezeTime: false,
  };
  private disposed = false;
  private pruneInterval = 0;

  constructor(callbacks: MultiplayerCallbacks) {
    this.callbacks = callbacks;
  }

  public getLocalPeerId(): string {
    return this.localPeerId;
  }

  public connect(username: string, appearance: AvatarAppearance) {
    this.disconnect();
    this.disposed = false;
    this.usePeerFallback = false;
    this.wsConnectedOnce = false;
    this.localUsername = username;
    this.roomCode = GLOBAL_WORLD_ROOM_ID;
    this.localAppearance = appearance;
    this.mode = 'connecting';
    this.emitStatus();

    this.connectWebSocket();

    this.pruneInterval = window.setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        return; // Server authoritative leave events manage cleanup cleanly
      }
      const now = Date.now();
      let changed = false;
      this.remotePlayers.forEach((p, id) => {
        if (now - p.lastSeenAt > 15000) {
          this.remotePlayers.delete(id);
          changed = true;
        }
      });
      if (changed) {
        this.callbacks.onRemotePlayersChange(Array.from(this.remotePlayers.values()));
        this.emitStatus();
      }
    }, 3000);
  }

  private getWsUrl(): string {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${protocol}//${window.location.host}/ws/multiplayer`;
  }

  private connectWebSocket() {
    if (this.disposed) return;
    try {
      const socket = new WebSocket(this.getWsUrl());
      this.ws = socket;
      let opened = false;

      const openTimeout = window.setTimeout(() => {
        if (!opened && !this.wsConnectedOnce && !this.disposed) {
          try {
            socket.close();
          } catch {
            // ignore
          }
          if (!this.usePeerFallback) {
            this.usePeerFallback = true;
            this.connectPeerJsFallback();
          }
        }
      }, 3500);

      socket.onopen = () => {
        if (this.disposed) {
          socket.close();
          return;
        }
        opened = true;
        this.wsConnectedOnce = true;
        window.clearTimeout(openTimeout);
        this.mode = 'client';
        this.emitStatus();

        socket.send(
          JSON.stringify({
            type: 'join',
            peerId: '',
            username: this.localUsername,
            isAdmin: isAdminUsername(this.localUsername),
            adminRole: getAdminRole(this.localUsername),
            appearance: this.localAppearance,
          } satisfies NetPacket)
        );
      };

      socket.onmessage = (evt) => {
        if (this.disposed) return;
        try {
          const pkt = JSON.parse(String(evt.data)) as NetPacket;
          this.handleClientPacket(pkt);
        } catch {
          // ignore malformed packet
        }
      };

      socket.onerror = () => {
        if (!opened && !this.wsConnectedOnce && !this.disposed && !this.usePeerFallback) {
          window.clearTimeout(openTimeout);
          this.usePeerFallback = true;
          this.connectPeerJsFallback();
        }
      };

      socket.onclose = () => {
        window.clearTimeout(openTimeout);
        if (this.disposed) return;
        if (this.usePeerFallback) return;

        this.remotePlayers.clear();
        this.callbacks.onRemotePlayersChange([]);
        this.mode = 'connecting';
        this.emitStatus();

        window.clearTimeout(this.wsReconnectTimer);
        this.wsReconnectTimer = window.setTimeout(() => {
          if (!this.disposed && !this.usePeerFallback) {
            this.connectWebSocket();
          }
        }, 1800);
      };
    } catch {
      if (!this.usePeerFallback) {
        this.usePeerFallback = true;
        this.connectPeerJsFallback();
      }
    }
  }

  private connectPeerJsFallback() {
    if (this.disposed) return;
    const hostId = GLOBAL_WORLD_ROOM_ID.toLowerCase();

    try {
      const peer = new Peer(hostId, { debug: 0 });
      this.peer = peer;

      peer.on('open', (id) => {
        if (this.disposed) return;
        this.localPeerId = id;
        this.mode = 'host';
        this.emitStatus();
      });

      peer.on('connection', (conn) => {
        if (this.disposed) return;
        this.setupHostConnection(conn);
      });

      peer.on('error', (err) => {
        if (this.disposed) return;
        if (err && (err as { type?: string }).type === 'unavailable-id') {
          try {
            peer.destroy();
          } catch {
            // ignore
          }
          this.connectAsPeerClient(hostId);
        } else {
          this.mode = 'offline';
          this.emitStatus();
        }
      });
    } catch {
      this.mode = 'offline';
      this.emitStatus();
    }
  }

  private connectAsPeerClient(hostId: string) {
    if (this.disposed) return;
    try {
      const peer = new Peer({ debug: 0 });
      this.peer = peer;

      peer.on('open', (id) => {
        if (this.disposed) return;
        this.localPeerId = id;
        const conn = peer.connect(hostId, { reliable: true });
        this.hostConn = conn;

        conn.on('open', () => {
          if (this.disposed) return;
          this.mode = 'client';
          this.emitStatus();
          conn.send({
            type: 'join',
            peerId: this.localPeerId,
            username: this.localUsername,
            isAdmin: isAdminUsername(this.localUsername),
            adminRole: getAdminRole(this.localUsername),
            appearance: this.localAppearance,
          } satisfies NetPacket);
        });

        conn.on('data', (raw) => {
          this.handleClientPacket(raw as NetPacket);
        });

        conn.on('close', () => {
          if (this.disposed) return;
          this.remotePlayers.clear();
          this.callbacks.onRemotePlayersChange([]);
          this.mode = 'offline';
          this.emitStatus();
        });
      });

      peer.on('error', () => {
        if (this.disposed) return;
        this.mode = 'offline';
        this.emitStatus();
      });
    } catch {
      this.mode = 'offline';
      this.emitStatus();
    }
  }

  private broadcastFromHost(pkt: NetPacket, excludePeerId?: string) {
    this.clientConns.forEach((otherConn, id) => {
      if (id !== excludePeerId && otherConn.open) {
        otherConn.send(pkt);
      }
    });
  }

  private setupHostConnection(conn: DataConnection) {
    conn.on('data', (raw) => {
      const pkt = raw as NetPacket;
      if (!pkt || typeof pkt !== 'object') return;

      if (pkt.type === 'join') {
        const upper = pkt.username.trim().toUpperCase();
        if (this.bannedUsernames.has(upper)) {
          conn.send({
            type: 'ban',
            targetPeerId: conn.peer,
            targetUsername: pkt.username,
            senderUsername: 'ADMIN',
            reason: 'You have been banned from Barangay Bacao by an Admin.',
          } satisfies NetPacket);
          window.setTimeout(() => conn.close(), 150);
          return;
        }

        const existingSnapshot = Array.from(this.remotePlayers.values()).map(
          ({ lastSeenAt: _ts, ...rest }) => rest
        );

        this.clientConns.set(conn.peer, conn);
        const role = getAdminRole(pkt.username);
        const joinedState: RemotePlayerState = {
          peerId: conn.peer,
          username: pkt.username,
          isAdmin: role !== null,
          adminRole: role,
          appearance: pkt.appearance,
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
          lastSeenAt: Date.now(),
        };
        this.remotePlayers.set(conn.peer, joinedState);

        if (conn.open) {
          conn.send({
            type: 'init',
            peerId: conn.peer,
            players: existingSnapshot,
            dayNightProgress: this.hostClockState.dayNightProgress,
            freezeTime: this.hostClockState.freezeTime,
          } satisfies NetPacket);
        }

        const { lastSeenAt: _ts2, ...joinedNet } = joinedState;
        this.broadcastFromHost({ type: 'state', player: joinedNet }, conn.peer);

        this.callbacks.onRemotePlayersChange(Array.from(this.remotePlayers.values()));
        this.emitStatus();
        return;
      }

      if (pkt.type === 'state') {
        const role = getAdminRole(pkt.player.username);
        const sender: RemotePlayerState = {
          ...pkt.player,
          peerId: conn.peer,
          isAdmin: role !== null,
          adminRole: role,
          lastSeenAt: Date.now(),
        };
        this.remotePlayers.set(conn.peer, sender);
        this.callbacks.onRemotePlayersChange(Array.from(this.remotePlayers.values()));
        this.broadcastFromHost({ type: 'state', player: sender }, conn.peer);
        return;
      }

      if (pkt.type === 'tracer') {
        this.callbacks.onRemoteTracer(pkt.tracer);
        this.broadcastFromHost(pkt, conn.peer);
        return;
      }

      if (pkt.type === 'clock') {
        this.hostClockState = {
          dayNightProgress: pkt.dayNightProgress,
          freezeTime: pkt.freezeTime,
        };
        this.callbacks.onClockSync?.(pkt.dayNightProgress, pkt.freezeTime);
        this.broadcastFromHost(pkt, conn.peer);
        return;
      }

      if (pkt.type === 'announce' && isAdminUsername(pkt.senderUsername)) {
        this.callbacks.onAnnouncement?.(pkt.senderUsername, pkt.message);
        this.broadcastFromHost(pkt, conn.peer);
        return;
      }

      if (pkt.type === 'world-event' && isAdminUsername(pkt.senderUsername)) {
        this.callbacks.onWorldEvent?.(pkt.event, pkt.senderUsername);
        this.broadcastFromHost(pkt, conn.peer);
        return;
      }

      if (pkt.type === 'smite' && isAdminUsername(pkt.senderUsername)) {
        if (pkt.targetPeerId === this.localPeerId || pkt.targetPeerId === 'host') {
          this.callbacks.onSmiteReceived?.(pkt.senderUsername);
        } else {
          const targetConn = this.clientConns.get(pkt.targetPeerId);
          if (targetConn?.open) targetConn.send(pkt);
        }
        return;
      }

      if (
        (pkt.type === 'kick' || pkt.type === 'ban') &&
        isAdminUsername(pkt.senderUsername)
      ) {
        this.executeAdminModeration(
          pkt.type,
          pkt.targetPeerId,
          pkt.type === 'ban' ? pkt.targetUsername : '',
          pkt.senderUsername
        );
      }
    });

    conn.on('close', () => {
      this.clientConns.delete(conn.peer);
      this.remotePlayers.delete(conn.peer);
      this.broadcastFromHost({ type: 'leave', peerId: conn.peer });
      this.callbacks.onRemotePlayersChange(Array.from(this.remotePlayers.values()));
      this.emitStatus();
    });
  }

  private handleClientPacket(pkt: NetPacket) {
    if (!pkt || typeof pkt !== 'object') return;

    if (pkt.type === 'init') {
      this.localPeerId = pkt.peerId;
      this.remotePlayers.clear();
      const now = Date.now();
      for (const p of pkt.players) {
        if (p.peerId === this.localPeerId) continue;
        const role = getAdminRole(p.username);
        this.remotePlayers.set(p.peerId, {
          ...p,
          isAdmin: role !== null,
          adminRole: role,
          lastSeenAt: now,
        });
      }
      this.callbacks.onClockSync?.(pkt.dayNightProgress, pkt.freezeTime);
      this.callbacks.onRemotePlayersChange(Array.from(this.remotePlayers.values()));
      this.emitStatus();
      return;
    }

    if (pkt.type === 'leave') {
      if (this.remotePlayers.delete(pkt.peerId)) {
        this.callbacks.onRemotePlayersChange(Array.from(this.remotePlayers.values()));
        this.emitStatus();
      }
      return;
    }

    if (pkt.type === 'state') {
      if (pkt.player.peerId === this.localPeerId) return;
      const role = getAdminRole(pkt.player.username);
      this.remotePlayers.set(pkt.player.peerId, {
        ...pkt.player,
        isAdmin: role !== null,
        adminRole: role,
        lastSeenAt: Date.now(),
      });
      this.callbacks.onRemotePlayersChange(Array.from(this.remotePlayers.values()));
      this.emitStatus();
    } else if (pkt.type === 'tracer') {
      this.callbacks.onRemoteTracer(pkt.tracer);
    } else if (pkt.type === 'clock') {
      this.callbacks.onClockSync?.(pkt.dayNightProgress, pkt.freezeTime);
    } else if (pkt.type === 'announce') {
      this.callbacks.onAnnouncement?.(pkt.senderUsername, pkt.message);
    } else if (pkt.type === 'world-event') {
      this.callbacks.onWorldEvent?.(pkt.event, pkt.senderUsername);
    } else if (pkt.type === 'smite') {
      if (pkt.targetPeerId === this.localPeerId) {
        this.callbacks.onSmiteReceived?.(pkt.senderUsername);
      }
    } else if (pkt.type === 'kick' || pkt.type === 'ban') {
      if (
        pkt.targetPeerId === this.localPeerId ||
        (pkt.type === 'ban' &&
          pkt.targetUsername.toUpperCase() === this.localUsername.toUpperCase())
      ) {
        this.callbacks.onKickedOrBanned(pkt.type, pkt.reason);
        this.disconnect();
      }
    }
  }

  private sendPacket(pkt: NetPacket) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(pkt));
      return;
    }
    if (this.mode === 'host') {
      this.broadcastFromHost(pkt);
    } else if (this.hostConn && this.hostConn.open) {
      this.hostConn.send(pkt);
    }
  }

  public sendLocalState(
    payload: Omit<
      RemotePlayerState,
      'peerId' | 'username' | 'isAdmin' | 'adminRole' | 'appearance' | 'lastSeenAt'
    >
  ) {
    if (this.mode !== 'host' && this.mode !== 'client') return;
    const role = getAdminRole(this.localUsername);
    const player: Omit<RemotePlayerState, 'lastSeenAt'> = {
      peerId: this.localPeerId || 'local',
      username: this.localUsername,
      isAdmin: role !== null,
      adminRole: role,
      appearance: this.localAppearance,
      ...payload,
    };
    this.sendPacket({ type: 'state', player });
  }

  public sendTracer(tracer: Omit<NetTracerEvent, 'peerId'>) {
    if (this.mode !== 'host' && this.mode !== 'client') return;
    this.sendPacket({
      type: 'tracer',
      tracer: { ...tracer, peerId: this.localPeerId || 'local' },
    });
  }

  public syncClock(dayNightProgress: number, freezeTime: boolean) {
    this.hostClockState = { dayNightProgress, freezeTime };
    if (this.mode !== 'host' && this.mode !== 'client') return;
    this.sendPacket({ type: 'clock', dayNightProgress, freezeTime });
  }

  public sendAnnouncement(message: string) {
    if (!isAdminUsername(this.localUsername)) return;
    this.callbacks.onAnnouncement?.(this.localUsername, message);
    if (this.mode !== 'host' && this.mode !== 'client') return;
    this.sendPacket({
      type: 'announce',
      senderUsername: this.localUsername,
      message,
    });
  }

  public sendWorldEvent(event: 'erupt' | 'attacker') {
    if (!isAdminUsername(this.localUsername)) return;
    if (this.mode !== 'host' && this.mode !== 'client') return;
    this.sendPacket({
      type: 'world-event',
      event,
      senderUsername: this.localUsername,
    });
  }

  public smitePlayer(targetPeerId: string) {
    if (!isAdminUsername(this.localUsername)) return;
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.sendPacket({
        type: 'smite',
        targetPeerId,
        senderUsername: this.localUsername,
      });
      return;
    }
    if (this.mode === 'host') {
      const targetConn = this.clientConns.get(targetPeerId);
      if (targetConn?.open) {
        targetConn.send({
          type: 'smite',
          targetPeerId,
          senderUsername: this.localUsername,
        } satisfies NetPacket);
      }
    } else if (this.hostConn?.open) {
      this.hostConn.send({
        type: 'smite',
        targetPeerId,
        senderUsername: this.localUsername,
      } satisfies NetPacket);
    }
  }

  public kickPlayer(targetPeerId: string) {
    if (!isAdminUsername(this.localUsername)) return;
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.sendPacket({
        type: 'kick',
        targetPeerId,
        senderUsername: this.localUsername,
        reason: `You were kicked from Barangay Bacao by Admin ${this.localUsername}.`,
      });
      return;
    }
    if (this.mode === 'host') {
      this.executeAdminModeration('kick', targetPeerId, '', this.localUsername);
    } else if (this.hostConn?.open) {
      this.hostConn.send({
        type: 'kick',
        targetPeerId,
        senderUsername: this.localUsername,
        reason: `You were kicked from Barangay Bacao by Admin ${this.localUsername}.`,
      } satisfies NetPacket);
    }
  }

  public banPlayer(targetPeerId: string, targetUsername: string) {
    if (!isAdminUsername(this.localUsername)) return;
    this.bannedUsernames.add(targetUsername.trim().toUpperCase());
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.sendPacket({
        type: 'ban',
        targetPeerId,
        targetUsername,
        senderUsername: this.localUsername,
        reason: `You were banned from Barangay Bacao by Admin ${this.localUsername}.`,
      });
      return;
    }
    if (this.mode === 'host') {
      this.executeAdminModeration(
        'ban',
        targetPeerId,
        targetUsername,
        this.localUsername
      );
    } else if (this.hostConn?.open) {
      this.hostConn.send({
        type: 'ban',
        targetPeerId,
        targetUsername,
        senderUsername: this.localUsername,
        reason: `You were banned from Barangay Bacao by Admin ${this.localUsername}.`,
      } satisfies NetPacket);
    }
  }

  private executeAdminModeration(
    kind: 'kick' | 'ban',
    targetPeerId: string,
    targetUsername: string,
    senderUsername: string
  ) {
    if (kind === 'ban' && targetUsername) {
      this.bannedUsernames.add(targetUsername.trim().toUpperCase());
    }
    const conn = this.clientConns.get(targetPeerId);
    if (conn) {
      const reason =
        kind === 'ban'
          ? `You have been permanently banned from Barangay Bacao by Admin ${senderUsername}.`
          : `You were kicked from Barangay Bacao by Admin ${senderUsername}.`;
      if (conn.open) {
        conn.send(
          kind === 'ban'
            ? ({
                type: 'ban',
                targetPeerId,
                targetUsername,
                senderUsername,
                reason,
              } satisfies NetPacket)
            : ({
                type: 'kick',
                targetPeerId,
                senderUsername,
                reason,
              } satisfies NetPacket)
        );
      }
      window.setTimeout(() => conn.close(), 120);
      this.clientConns.delete(targetPeerId);
    }
    this.remotePlayers.delete(targetPeerId);
    this.callbacks.onRemotePlayersChange(Array.from(this.remotePlayers.values()));
    this.emitStatus();
  }

  private emitStatus() {
    this.callbacks.onStatusChange({
      mode: this.mode,
      peerCount: 1 + this.remotePlayers.size,
      roomCode: this.roomCode,
    });
  }

  public disconnect() {
    this.disposed = true;
    window.clearTimeout(this.wsReconnectTimer);
    clearInterval(this.pruneInterval);
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }
    this.clientConns.forEach((c) => {
      try {
        c.close();
      } catch {
        // ignore
      }
    });
    this.clientConns.clear();
    if (this.hostConn) {
      try {
        this.hostConn.close();
      } catch {
        // ignore
      }
      this.hostConn = null;
    }
    if (this.peer) {
      try {
        this.peer.destroy();
      } catch {
        // ignore
      }
      this.peer = null;
    }
    this.remotePlayers.clear();
    this.mode = 'offline';
  }
}
