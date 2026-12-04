const mineflayer = require('mineflayer');

const botConfig = {
  host: 'murder-mc.mcsh.gg',
  port: 25565,
  username: 'Drone',
  hideErrors: true,
  physicsEnabled: false
};

const botPassword = 'Drone984';
let spinInterval = null;
let yaw = 0;

function createBot() {
  const bot = mineflayer.createBot(botConfig);

  bot._client.on('add_resource_pack', (data) => {
    bot._client.write('resource_pack_receive', { uuid: data.uuid, result: 1 });
  });

  bot.on('windowOpen', async () => {
    setTimeout(async () => {
      try {
        bot._client.write('item_name', { itemName: botPassword });
        await bot.clickWindow(2, 0, 0);
      } catch (e) {}
    }, 1000);
  });

  bot.on('spawn', () => {
    console.log('Bot joined the server');
    if (spinInterval) clearInterval(spinInterval);

    setTimeout(() => {
      bot.chat(`/login ${botPassword}`);
    }, 2000);

    setTimeout(() => {
      spinInterval = setInterval(() => {
        if (!bot.entity) return;
        yaw = (yaw + 0.5) % (Math.PI * 2);
        bot.look(yaw, 0, true);
        bot.swingArm();
      }, 8000);
    }, 4500);
  });

  bot.on('kicked', (reason) => {
    console.log('Bot kicked:', JSON.stringify(reason));
  });

  bot.on('error', (err) => {
    console.log('Error:', err.message);
  });

  bot.on('end', () => {
    console.log('Disconnected, reconnecting in 15 seconds...');
    if (spinInterval) clearInterval(spinInterval);
    bot.removeAllListeners();
    setTimeout(createBot, 15000);
  });
}

createBot();
