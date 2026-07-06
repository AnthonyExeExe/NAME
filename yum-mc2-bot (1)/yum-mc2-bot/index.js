import mineflayer from 'mineflayer';

const HOST = 'CatNow.aternos.me';
const PORT = 55518;
const USERNAME = 'YUM_MC2';

const MIN_RECONNECT_MS = 15_000;
const MAX_RECONNECT_MS = 300_000;
let reconnectDelay = MIN_RECONNECT_MS;
let activeBot = null;
let reconnecting = false;

process.on('uncaughtException', (err) => {
  console.error('[YUM_MC2] Error no capturado:', err.message);
});
process.on('unhandledRejection', (reason) => {
  console.error('[YUM_MC2] Promesa rechazada:', reason);
});

function scheduleReconnect(currentBot) {
  if (reconnecting) return;
  reconnecting = true;
  activeBot = null;
  console.log(`[YUM_MC2] Reconectando en ${reconnectDelay / 1000}s...`);
  setTimeout(() => {
    reconnecting = false;
    createBot();
  }, reconnectDelay);
  reconnectDelay = Math.min(reconnectDelay * 2, MAX_RECONNECT_MS);
}

function createBot() {
  console.log(`[YUM_MC2] Conectando a ${HOST}:${PORT} como ${USERNAME}...`);

  let currentBot;
  try {
    currentBot = mineflayer.createBot({
      host: HOST,
      port: PORT,
      username: USERNAME,
      auth: 'offline',
      hideErrors: false,
      viewDistance: 'tiny',
      checkTimeoutInterval: 30_000,
      skipValidation: true,
      physicsEnabled: false,
    });
  } catch (err) {
    console.error('[YUM_MC2] No se pudo crear el bot:', err);
    scheduleReconnect(null);
    return;
  }

  activeBot = currentBot;
  let afkInterval = null;

  const isCurrent = () => activeBot === currentBot;

  currentBot.on('spawn', () => {
    if (!isCurrent()) return;
    reconnectDelay = MIN_RECONNECT_MS;
    reconnecting = false;
    console.log('[YUM_MC2] Conectado y en el mundo!');
    currentBot.chat('YUM_MC2 conectado.');
    afkInterval = setInterval(() => {
      if (!isCurrent() || !currentBot.entity) return;
      const yaw = currentBot.entity.yaw + Math.PI / 4;
      currentBot.look(yaw, 0, false).catch(() => {});
    }, 25_000);
  });

  currentBot.on('chat', (username, message) => {
    if (!isCurrent() || username === USERNAME) return;
    const msg = message.toLowerCase().trim();
    console.log(`[CHAT] <${username}> ${message}`);
    if (msg === '!ping') currentBot.chat(`Pong, ${username}!`);
    else if (msg === '!pos') {
      const p = currentBot.entity.position;
      currentBot.chat(`Posicion: X=${p.x.toFixed(1)} Y=${p.y.toFixed(1)} Z=${p.z.toFixed(1)}`);
    } else if (msg === '!help') currentBot.chat('Comandos: !ping | !pos | !help');
    else if (msg === '!skin') currentBot.chat('Mi skin es de YOM_MC.');
  });

  currentBot.on('death', () => {
    if (!isCurrent()) return;
    console.log('[YUM_MC2] Murio, respawneando...');
    currentBot.respawn();
  });

  currentBot.on('error', (err) => {
    if (!isCurrent()) return;
    console.error('[YUM_MC2] Error:', err.message);
  });

  currentBot.on('kicked', (reason) => {
    if (!isCurrent()) return;
    console.warn('[YUM_MC2] Expulsado:', reason);
    scheduleReconnect(currentBot);
  });

  currentBot.on('end', (reason) => {
    if (!isCurrent()) return;
    console.log('[YUM_MC2] Desconectado:', reason);
    scheduleReconnect(currentBot);
  });
}

console.log('[YUM_MC2] Iniciando bot 24/7...');
createBot();
