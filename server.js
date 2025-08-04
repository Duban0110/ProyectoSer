// server.js ----------------------------------------------------------
const express = require('express');
const app     = express();
const http    = require('http').createServer(app);
const io      = require('socket.io')(http, { cors: { origin: '*' } });

const PORT = 3000;
app.use(express.static('public'));

let state = { puntos:{}, finalistas:[], esFinal:false, ganador:null };

io.on('connection', socket => {
  /* 1️⃣  Estado inicial */
  socket.emit('state', state);

  /* 2️⃣  Parches de estado */
  socket.on('update', patch => {
    state = { ...state, ...patch };
    io.emit('state', state);
  });

  /* 3️⃣  Reinicio total */
  socket.on('reset', freshState => {
    state = freshState;
    io.emit('state', state);
  });

  /* 4️⃣  🔔 REPETIDOR DE TOASTS  */
  socket.on('toast', data => {
    // data = { msg, type }
    io.emit('toast', data);        // re-envía a TODOS, incluso quien la envió
  });
});

http.listen(PORT, '0.0.0.0', () =>
  console.log(`🎉  Trivia server listo en http://localhost:${PORT}`)
);
