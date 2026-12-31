// PESCE PALLA PARTY — Trasporto Multiplayer P2P (PeerJS Host-Authoritative)
window.PufferNet = (function () {
  'use strict';

  const CFG = window.PufferEngine.GAME_CONFIG;
  const PREFIX = CFG.PEER_PREFIX;
  let peer = null;
  let role = null; // 'host' | 'guest'
  let roomCode = null;
  let hostConn = null;
  const guestConns = new Map(); // peerId -> DataConnection
  let callbacks = {};

  function destroy() {
    guestConns.forEach(conn => { try { conn.close(); } catch {} });
    guestConns.clear();
    if (hostConn) { try { hostConn.close(); } catch {} hostConn = null; }
    if (peer) { try { peer.destroy(); } catch {} peer = null; }
    role = null;
    roomCode = null;
  }

  function isAvailable() {
    return typeof window.Peer === 'function';
  }

  function hostRoom(code, cbs) {
    destroy();
    if (!isAvailable()) {
      return Promise.reject(new Error('Libreria multiplayer (PeerJS) non caricata. Riprova tra poco o gioca contro i Bot!'));
    }
    callbacks = cbs || {};
    role = 'host';
    roomCode = code.toUpperCase();

    return new Promise((resolve, reject) => {
      let settled = false;
      const peerId = PREFIX + roomCode;
      peer = new window.Peer(peerId);

      peer.on('open', id => {
        settled = true;
        resolve({ peerId: id, roomCode });
      });

      peer.on('connection', conn => {
        conn.on('open', () => {
          guestConns.set(conn.peer, conn);
          if (callbacks.onGuestOpen) callbacks.onGuestOpen(conn.peer);
        });
        conn.on('data', msg => {
          if (callbacks.onGuestMessage) callbacks.onGuestMessage(conn.peer, msg);
        });
        conn.on('close', () => {
          guestConns.delete(conn.peer);
          if (callbacks.onGuestClose) callbacks.onGuestClose(conn.peer);
        });
        conn.on('error', () => {
          guestConns.delete(conn.peer);
          if (callbacks.onGuestClose) callbacks.onGuestClose(conn.peer);
        });
      });

      peer.on('error', err => {
        if (!settled) {
          settled = true;
          reject(err);
        } else if (callbacks.onError) {
          callbacks.onError(err);
        }
      });
    });
  }

  function joinRoom(code, cbs) {
    destroy();
    if (!isAvailable()) {
      return Promise.reject(new Error('Libreria multiplayer (PeerJS) non caricata.'));
    }
    callbacks = cbs || {};
    role = 'guest';
    roomCode = code.toUpperCase();

    return new Promise((resolve, reject) => {
      let settled = false;
      peer = new window.Peer();

      peer.on('open', myId => {
        const targetId = PREFIX + roomCode;
        hostConn = peer.connect(targetId, { reliable: true });

        const timeout = setTimeout(() => {
          if (!settled) {
            settled = true;
            destroy();
            reject(new Error(`Stanza "${roomCode}" non trovata o Host offline.`));
          }
        }, CFG.JOIN_ROOM_TIMEOUT_MS);

        hostConn.on('open', () => {
          clearTimeout(timeout);
          settled = true;
          resolve({ peerId: myId, roomCode });
        });

        hostConn.on('data', msg => {
          if (callbacks.onHostMessage) callbacks.onHostMessage(msg);
        });

        hostConn.on('close', () => {
          if (callbacks.onHostClose) callbacks.onHostClose();
        });

        hostConn.on('error', err => {
          clearTimeout(timeout);
          if (!settled) {
            settled = true;
            destroy();
            reject(err);
          } else if (callbacks.onError) {
            callbacks.onError(err);
          }
        });
      });

      peer.on('error', err => {
        if (!settled) {
          settled = true;
          destroy();
          reject(err);
        } else if (callbacks.onError) {
          callbacks.onError(err);
        }
      });
    });
  }

  function broadcast(payload) {
    if (role !== 'host') return;
    guestConns.forEach(conn => {
      if (conn.open) {
        try { conn.send(payload); } catch {}
      }
    });
  }

  function sendToHost(payload) {
    if (role !== 'guest' || !hostConn || !hostConn.open) return;
    try { hostConn.send(payload); } catch {}
  }

  return {
    isAvailable,
    hostRoom,
    joinRoom,
    broadcast,
    sendToHost,
    destroy,
    getRole: () => role,
    getRoomCode: () => roomCode,
  };
})();
