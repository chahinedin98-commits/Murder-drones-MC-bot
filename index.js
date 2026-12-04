const mc = require('minecraft-protocol');

const botConfig = {
  host: 'murder-mc.mcsh.gg',
  port: 25565,
  username: 'Drone'
};

const botPassword = 'Drone984';
let moveInterval = null;
let reconnectTimeout = null;
let isConnecting = false;
let pos = { x: 0, y: 64, z: 0 };
let angle = 0;

function createBot() {
  if (isConnecting) return;
  isConnecting = true;
  if (reconnectTimeout) clearTimeout(reconnectTimeout);

  const client = mc.createClient(botConfig);

  client.on('add_resource_pack', (data) => {
    client.write('resource_pack_receive', { uuid: data.uuid, result: 1 });
  });

  client.on('position', (packet) => {
    pos.x = packet.x;
    pos.y = packet.y;
    pos.z = packet.z;
    if (packet.teleportId !== undefined) {
      client.write('teleport_confirm', { teleportId: packet.teleportId });
    }
  });

  client.on('login', () => {
    isConnecting = false;
    console.log('Bot joined the server');
    if (moveInterval) clearInterval(moveInterval);

    setTimeout(() => {
      client.write('chat_command', { command: `login ${botPassword}` });
    }, 2500);

    setTimeout(() => {
      moveInterval = setInterval(() => {
        angle += 0.5;
        const nextX = pos.x + Math.cos(angle) * 0.3;
        const nextZ = pos.z + Math.sin(angle) * 0.3;
        client.write('position', {
          x: nextX,
          y: pos.y,
          z: nextZ,
          onGround: true
        });
      }, 1500);
    }, 4500);
  });

  client.on('kick_disconnect', (packet) => {
    console.log('Bot kicked:', JSON.stringify(packet.reason));
  });

  client.on('disconnect', (packet) => {
    console.log('Bot kicked:', JSON.stringify(packet.reason));
  });

  client.on('error', (err) => {
    isConnecting = false;
    console.log('Error:', err.message);
  });

  client.on('end', () => {
    isConnecting = false;
    console.log('Disconnected, reconnecting in 15 seconds...');
    if (moveInterval) clearInterval(moveInterval);
    client.removeAllListeners();
    if (reconnectTimeout) clearTimeout(reconnectTimeout);
    reconnectTimeout = setTimeout(createBot, 15000);
  });
}

createBot();
