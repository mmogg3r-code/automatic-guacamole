import http from 'node:http';
import { WebSocketServer } from 'ws';
import { createApp } from './app.js';

const app = createApp();
const port = Number(process.env.PORT || 4000);

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws/events' });

wss.on('connection', (socket) => {
  let sequence = 0;

  const timer = setInterval(() => {
    sequence += 1;
    socket.send(
      JSON.stringify({
        sequence,
        type: sequence % 2 === 0 ? 'global_bet' : 'win_ticker',
        payload: {
          user: `player_${(sequence % 9) + 1}`,
          game: ['dice', 'crash', 'plinko', 'roulette', 'blackjack'][sequence % 5],
          amountEth: Number((0.05 + (sequence % 4) * 0.03).toFixed(3)),
        },
        emittedAt: Date.now(),
      }),
    );
  }, 1500);

  socket.on('close', () => clearInterval(timer));
});

server.listen(port, '0.0.0.0', () => {
  console.log(`Backend listening on http://0.0.0.0:${port}`);
});
