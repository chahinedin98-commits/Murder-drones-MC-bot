const http = require('http');
const mineflayer = require('mineflayer');

const webPort = process.env.PORT || 3000;
http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('Drone Bot is running');
}).listen(webPort);

const host = 'MD98.aternos.me';
const port = 43111;
const username = 'Drone';
const auth = 'offline';
const version = '1.21.4';

let spinTimer = null;
let reconnectTimer = null;
let isShuttingDown = false;
let currentBot = null;

function scheduleReconnect(delayMs = 15000) {
  if (isShuttingDown || reconnectTimer) return;
  console.log(`[reconnect] Reconnecting in ${delayMs / 1000}s...`);
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    startBot();
  }, delayMs);
}

function cleanupBot() {
  if (spinTimer) {
    clearInterval(spinTimer);
    spinTimer = null;
  }
  if (currentBot) {
    currentBot.removeAllListeners();
    currentBot = null;
  }
}

function startBot() {
  cleanupBot();
  console.log(`[connecting] ${host}:${port} (${version}) as ${username}...`);

  const bot = mineflayer.createBot({
    host,
    port,
    username,
    auth,
    version,
  });

  currentBot = bot;

  bot.on('resourcePack', (url, hash) => {
    console.log('[resourcePack] Accepting server resource pack...');
    setTimeout(() => {
      try {
        bot.acceptResourcePack();
      } catch (e) {}
    }, 500);
  });

  bot.on('login', () => {
    console.log(`[connected] Logged in as ${username}`);
  });

  bot.on('spawn', () => {
    console.log(`[ready] Bot spawned and spinning!`);

    if (spinTimer) clearInterval(spinTimer);

    spinTimer = setInterval(() => {
      if (!bot.entity) return;
      const nextYaw = bot.entity.yaw + 0.15;
      bot.look(nextYaw, 0, true);
    }, 100);
  });

  bot.on('kicked', (reason) => {
    console.log('[kicked]', reason);
  });

  bot.on('error', (err) => {
    console.log('[error]', err.message);
  });

  bot.on('end', (reason) => {
    console.log(`[disconnected] ${reason}`);
    cleanupBot();
    scheduleReconnect(15000);
  });
}

process.on('SIGINT', () => {
  isShuttingDown = true;
  cleanupBot();
  if (reconnectTimer) clearTimeout(reconnectTimer);
  process.exit(0);
});

startBot();
