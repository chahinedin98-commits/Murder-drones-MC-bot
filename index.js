const http = require('http');
const mineflayer = require('mineflayer');

const webPort = process.env.PORT || 3000;
http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('Bot is running');
}).listen(webPort);

const host = 'Murderdroness.aternos.me';
const port = 35188;
const username = 'worker_drone';
const auth = 'offline';
const version = '1.20.4';
const ownerName = 'SD__C';

let targetYaw = 0;
let isWalking = true;
let aiTimer = null;
let reconnectTimer = null;
let isShuttingDown = false;
let lastAttackTime = 0;
let currentBot = null;

function scheduleReconnect(delayMs = 20000) {
  if (isShuttingDown || reconnectTimer) return;
  console.log(`[reconnect] Reconnecting in ${delayMs / 1000}s...`);
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    startBot();
  }, delayMs);
}

function getNearbyPlayer(bot) {
  let closest = null;
  let minDistance = 5.5;

  for (const id in bot.entities) {
    const entity = bot.entities[id];
    if (!entity || entity === bot.entity) continue;

    const isPlayer = entity.type === 'player' || entity.name === 'player';
    if (!isPlayer || entity.username === ownerName) continue;

    const dist = bot.entity.position.distanceTo(entity.position);
    if (minDistance > dist) {
      minDistance = dist;
      closest = entity;
    }
  }

  return closest;
}

function cleanupBot() {
  if (aiTimer) {
    clearInterval(aiTimer);
    aiTimer = null;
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

  bot.on('login', () => {
    console.log(`[connected] Logged in as ${username}`);
  });

  bot.on('spawn', () => {
    console.log(`[ready] Bot spawned! Player self-defense active.`);
    targetYaw = bot.entity.yaw;
    isWalking = true;

    if (aiTimer) clearInterval(aiTimer);

    aiTimer = setInterval(() => {
      if (!bot.entity) return;
      targetYaw += (Math.random() - 0.5) * Math.PI * 1.2;
      isWalking = Math.random() > 0.2;
    }, 3000);
  });

  bot.on('physicsTick', () => {
    if (!bot.entity) return;

    const targetPlayer = getNearbyPlayer(bot);

    if (targetPlayer) {
      const dist = bot.entity.position.distanceTo(targetPlayer.position);
      const targetPos = targetPlayer.position.offset(0, targetPlayer.height * 0.85, 0);
      bot.lookAt(targetPos, true);

      const shouldChase = dist > 2.4;
      bot.setControlState('forward', shouldChase);
      bot.setControlState('jump', bot.entity.isInWater || (shouldChase && bot.entity.isCollidedHorizontally));

      if (3.1 >= dist) {
        const now = Date.now();
        if (now - lastAttackTime >= 650) {
          bot.swingArm('right');
          bot.attack(targetPlayer);
          lastAttackTime = now;
        }
      }
      return;
    }

    let diff = targetYaw - bot.entity.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (-Math.PI > diff) diff += Math.PI * 2;

    if (Math.abs(diff) > 0.02) {
      bot.look(bot.entity.yaw + diff * 0.12, 0, true);
    }

    bot.setControlState('forward', isWalking);

    const shouldJump =
      bot.entity.isInWater ||
      (isWalking && bot.entity.onGround && bot.entity.isCollidedHorizontally);
    bot.setControlState('jump', shouldJump);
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
    scheduleReconnect(20000);
  });
}

process.on('SIGINT', () => {
  isShuttingDown = true;
  cleanupBot();
  if (reconnectTimer) clearTimeout(reconnectTimer);
  process.exit(0);
});

startBot();
