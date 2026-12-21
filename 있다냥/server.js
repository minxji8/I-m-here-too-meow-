const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  transports: ['websocket', 'polling'],
  cors: { origin: false },
  maxHttpBufferSize: 1e6,
  pingInterval: 20000,
  pingTimeout: 20000
});

const PORT = Number(process.env.PORT) || 3000;
const rooms = new Map();

app.disable('x-powered-by');
app.use(express.static(__dirname, { extensions: ['html'] }));
app.get('/health', (_req, res) => res.json({ ok: true, rooms: rooms.size }));

function makeCode() {
  let code;
  do { code = String(Math.floor(100000 + Math.random() * 900000)); }
  while (rooms.has(code));
  return code;
}
function cleanName(value) {
  return String(value || '').trim().slice(0, 14) || '집사';
}
function leaveRoom(socket) {
  const code = socket.data.roomCode;
  if (!code) return;
  const room = rooms.get(code);
  socket.leave(code);
  socket.data.roomCode = null;
  if (!room) return;
  if (room.hostId === socket.id) {
    const otherId = room.guestId;
    rooms.delete(code);
    if (otherId) io.to(otherId).emit('room-error', { message: '방장이 나가서 방이 종료됐어요.' });
  } else if (room.guestId === socket.id) {
    room.guestId = null;
    io.to(room.hostId).emit('player-left');
  }
}

io.on('connection', socket => {
  socket.on('create-room', ({ nickname } = {}) => {
    leaveRoom(socket);
    const code = makeCode();
    const room = {
      hostId: socket.id,
      guestId: null,
      hostName: cleanName(nickname),
      guestName: null,
      state: null
    };
    rooms.set(code, room);
    socket.data.roomCode = code;
    socket.data.nickname = room.hostName;
    socket.join(code);
    socket.emit('room-created', { roomCode: code });
  });

  socket.on('join-room', ({ roomCode, nickname } = {}) => {
    leaveRoom(socket);
    const code = String(roomCode || '').replace(/\D/g, '').slice(0, 6);
    const room = rooms.get(code);
    if (!/^\d{6}$/.test(code) || !room) {
      socket.emit('room-error', { message: '방을 찾을 수 없어요. 방 코드와 방장의 서버 상태를 확인해 주세요.' });
      return;
    }
    if (room.hostId === socket.id || room.guestId) {
      socket.emit('room-error', { message: '이미 두 명이 참여 중인 방이에요.' });
      return;
    }
    room.guestId = socket.id;
    room.guestName = cleanName(nickname);
    socket.data.roomCode = code;
    socket.data.nickname = room.guestName;
    socket.join(code);
    socket.emit('room-joined', {
      roomCode: code,
      hostName: room.hostName,
      state: room.state
    });
    io.to(room.hostId).emit('player-joined', {
      name: room.guestName,
      state: room.state
    });
  });

  socket.on('state-update', ({ roomCode, state } = {}) => {
    const code = String(roomCode || '');
    const room = rooms.get(code);
    if (!room || socket.data.roomCode !== code) return;
    if (!state || typeof state !== 'object' || !Array.isArray(state.cats)) return;
    // 마지막으로 수신한 스냅샷을 보관해 재접속/입장한 플레이어에게 전달합니다.
    room.state = state;
    socket.to(code).emit('state-update', { state });
  });

  socket.on('leave-room', () => leaveRoom(socket));
  socket.on('disconnect', () => leaveRoom(socket));
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`나도 있어냥 멀티플레이 서버 실행 중: http://localhost:${PORT}`);
  console.log('같은 Wi-Fi 친구 접속: http://이 컴퓨터의-LAN-IP:' + PORT);
});
