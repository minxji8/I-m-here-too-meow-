/**
 * 나도 있어냥 - Socket.IO 실시간 2인 멀티플레이
 * 서버가 방과 플레이어 수를 관리하고 게임 상태는 방 안에서만 중계합니다.
 */
(() => {
  const $ = (id) => document.getElementById(id);
  const modal = $('modal-multiplayer');
  if (!modal) return;

  let socket = null;
  let roomCode = null;
  let nickname = '';
  let partnerName = '';
  let role = null;
  let syncTimer = null;
  let applyingRemote = false;
  let lastStateSent = 0;
  let connected = false;
  const SYNC_MS = 180;

  function status(message, error = false) {
    const el = $('mp-status');
    if (el) {
      el.textContent = message;
      el.style.color = error ? 'var(--danger)' : 'var(--sage)';
    }
  }

  function players() {
    $('mp-players').textContent = connected
      ? `🐾 ${nickname} (나)  ·  🐾 ${partnerName || '친구'}`
      : `🐾 ${nickname || '집사'} · 친구를 기다리는 중`;
  }

  function showRoom(code) {
    $('mp-room-info').classList.remove('hidden');
    $('mp-code-display').textContent = code;
    $('mp-leave').classList.remove('hidden');
    $('mp-create').disabled = true;
    $('mp-join').disabled = true;
  }

  function resetUI() {
    $('mp-room-info').classList.add('hidden');
    $('mp-leave').classList.add('hidden');
    $('mp-create').disabled = false;
    $('mp-join').disabled = false;
    $('mp-players').textContent = '';
  }

  function stopSync() {
    if (syncTimer) clearInterval(syncTimer);
    syncTimer = null;
  }

  function disconnect(message = '싱글플레이로 돌아왔어요.') {
    stopSync();
    if (socket) {
      socket.removeAllListeners();
      socket.disconnect();
    }
    socket = null;
    roomCode = null;
    partnerName = '';
    role = null;
    connected = false;
    applyingRemote = false;
    resetUI();
    status(message);
  }

  function snapshot() {
    return window.NyangGameBridge ? window.NyangGameBridge.exportState() : null;
  }

  function sendState(force = false) {
    if (!socket || !socket.connected || !roomCode || applyingRemote) return;
    const now = Date.now();
    if (!force && now - lastStateSent < SYNC_MS) return;
    lastStateSent = now;
    const state = snapshot();
    if (state) socket.emit('state-update', { roomCode, state, sentAt: now });
  }

  function startSync() {
    stopSync();
    syncTimer = setInterval(() => sendState(), SYNC_MS);
  }

  function applyState(data) {
    if (!data || !window.NyangGameBridge) return;
    applyingRemote = true;
    try {
      window.NyangGameBridge.importState(data);
    } finally {
      // 렌더링 프레임 내 재전송 루프를 방지합니다.
      setTimeout(() => { applyingRemote = false; }, 30);
    }
  }

  function bindSocketEvents() {
    socket.on('room-created', ({ roomCode: code }) => {
      roomCode = code;
      role = 'host';
      showRoom(code);
      status('방이 만들어졌어요! 친구에게 6자리 코드를 알려주세요.');
      players();
    });

    socket.on('room-joined', ({ roomCode: code, hostName, state }) => {
      roomCode = code;
      role = 'guest';
      partnerName = hostName || '친구';
      showRoom(code);
      if (state) applyState(state);
      status('방에 입장했어요! 실시간으로 함께 돌보는 중 🐾');
      players();
      startSync();
      sendState(true);
    });

    socket.on('player-joined', ({ name, state }) => {
      partnerName = name || '친구';
      connected = true;
      players();
      if (state) applyState(state);
      status('친구가 입장했어요! 함께 플레이 중 🐾');
      startSync();
      sendState(true);
    });

    socket.on('player-left', () => {
      connected = false;
      partnerName = '';
      stopSync();
      status('친구가 나갔어요. 같은 방에서 다시 기다릴게요.');
      players();
    });

    socket.on('state-update', ({ state }) => {
      if (state) applyState(state);
    });

    socket.on('room-error', ({ message }) => {
      status(message || '방 연결에 실패했어요.', true);
      disconnect(message || '방 연결에 실패했어요.');
    });

    socket.on('connect_error', () => {
      status('서버에 연결할 수 없어요. 방을 만든 컴퓨터에서 서버가 실행 중인지 확인해 주세요.', true);
    });

    socket.on('disconnect', () => {
      connected = false;
      stopSync();
      status('서버 연결이 끊어졌어요. 서버와 네트워크를 확인해 주세요.', true);
      players();
    });

    socket.on('connect', () => {
      connected = true;
      players();
    });
  }

  function connectServer() {
    if (!window.io) {
      status('Socket.IO 클라이언트를 불러오지 못했어요. 페이지를 새로고침해 주세요.', true);
      return false;
    }
    if (socket) socket.disconnect();
    socket = window.io({ transports: ['websocket', 'polling'], reconnection: true, timeout: 8000 });
    bindSocketEvents();
    return true;
  }

  function getNickname() {
    const value = $('mp-nickname').value.trim();
    if (!value) {
      status('먼저 닉네임을 입력해 주세요.', true);
      $('mp-nickname').focus();
      return null;
    }
    nickname = value.slice(0, 14);
    return nickname;
  }

  function createRoom() {
    if (!getNickname()) return;
    disconnect('서버에 연결하는 중...');
    if (!connectServer()) return;
    let requested = false;
    const create = () => {
      if (requested || !socket) return;
      requested = true;
      socket.emit('create-room', { nickname });
    };
    if (socket.connected) create();
    else socket.once('connect', create);
    status('방을 만드는 중...');
  }

  function joinRoom() {
    if (!getNickname()) return;
    const code = $('mp-room-code').value.replace(/\D/g, '').slice(0, 6);
    if (!/^\d{6}$/.test(code)) {
      status('6자리 방 코드를 입력해 주세요.', true);
      return;
    }
    disconnect('서버에 연결하는 중...');
    if (!connectServer()) return;
    let requested = false;
    const join = () => {
      if (requested || !socket) return;
      requested = true;
      socket.emit('join-room', { roomCode: code, nickname });
    };
    if (socket.connected) join();
    else socket.once('connect', join);
    status('친구의 방에 접속하는 중...');
  }

  $('btn-multiplayer').addEventListener('click', () => {
    modal.classList.remove('hidden');
    if (!$('mp-nickname').value) $('mp-nickname').focus();
  });
  $('mp-create').addEventListener('click', createRoom);
  $('mp-join').addEventListener('click', joinRoom);
  $('mp-room-code').addEventListener('input', e => {
    e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6);
  });
  $('mp-copy-code').addEventListener('click', async () => {
    if (!roomCode) return;
    try {
      await navigator.clipboard.writeText(roomCode);
      status('방 코드를 복사했어요!');
    } catch (_) {
      status(`친구에게 이 코드를 알려주세요: ${roomCode}`);
    }
  });
  $('mp-leave').addEventListener('click', () => disconnect());
  window.addEventListener('beforeunload', () => {
    if (socket && roomCode) socket.emit('leave-room', { roomCode });
    if (socket) socket.disconnect();
  });
})();
