// bot.js - NREGA eKYC License Key Generator Telegram Bot
const TelegramBot = require('node-telegram-bot-api');
const crypto = require('crypto');

// ============================================================
// 🔧 CONFIGURATION — Edit these values before running
// ============================================================

const BOT_TOKEN = process.env.BOT_TOKEN || '8711082113:AAGAdnzQy5XYj0TftoV16By1An335PK7JnI';

// Add your Telegram user IDs (numbers only, comma-separated)
// To find your ID: message @userinfobot on Telegram
const ADMIN_IDS = (process.env.ADMIN_IDS || '7473459762')
    .split(',')
    .map(id => parseInt(id.trim()))
    .filter(Boolean);

// MUST MATCH machineId.js EXACTLY
const SECRET_KEY = "nrega-pro-v2-secure-key-2026-XyZ99";
const ALGORITHM = 'aes-256-ctr';

// ============================================================

const bot = new TelegramBot(BOT_TOKEN, { polling: true });

// ─────────────────────────────────────────────
// Encrypt (exact logic from keygen.js)
// ─────────────────────────────────────────────
function encrypt(text) {
    const iv = crypto.randomBytes(16);
    const key = crypto.createHash('sha256').update(String(SECRET_KEY)).digest('base64').substr(0, 32);
    const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    return iv.toString('hex') + ':' + encrypted;
}

// ─────────────────────────────────────────────
// Auth check
// ─────────────────────────────────────────────
function isAdmin(userId) {
    if (ADMIN_IDS.length === 0) {
        console.warn('⚠️  No ADMIN_IDS set — all users can access the bot!');
        return true;
    }
    return ADMIN_IDS.includes(userId);
}

// ─────────────────────────────────────────────
// Validate Machine ID: 16-char uppercase hex
// ─────────────────────────────────────────────
function isValidMachineId(mid) {
    return /^[A-F0-9]{16}$/.test(mid);
}

// ─────────────────────────────────────────────
// /start
// ─────────────────────────────────────────────
bot.onText(/\/start/, (msg) => {
    const userId = msg.from.id;
    const name = msg.from.first_name || 'User';

    if (!isAdmin(userId)) {
        return bot.sendMessage(msg.chat.id,
            `⛔ *Access Denied*\n\nYou are not authorized to use this bot.\n\nYour ID: \`${userId}\``,
            { parse_mode: 'Markdown' }
        );
    }

    bot.sendMessage(msg.chat.id,
        `👋 Welcome, *${name}*!\n\n` +
        `🔐 *NREGA eKYC License Key Generator*\n\n` +
        `Send me a *Machine ID* (16-character hex) and I'll generate the license key.\n\n` +
        `Your Telegram ID: \`${userId}\`\n\n` +
        `Type /help for instructions.`,
        { parse_mode: 'Markdown' }
    );
});

// ─────────────────────────────────────────────
// /help
// ─────────────────────────────────────────────
bot.onText(/\/help/, (msg) => {
    if (!isAdmin(msg.from.id)) return;

    bot.sendMessage(msg.chat.id,
        `📖 *How to use this bot*\n\n` +
        `1. Get the Machine ID from the user (they run machineId.js on their PC)\n` +
        `2. Send that 16-character ID to this bot\n` +
        `3. Copy the generated license key and send it to the user\n\n` +
        `*Valid Machine ID example:*\n\`A1B2C3D4E5F60789\`\n\n` +
        `*Commands:*\n` +
        `/start — Show welcome message\n` +
        `/myid — Show your Telegram user ID\n` +
        `/help — Show this guide`,
        { parse_mode: 'Markdown' }
    );
});

// ─────────────────────────────────────────────
// /myid — useful for initial setup
// ─────────────────────────────────────────────
bot.onText(/\/myid/, (msg) => {
    bot.sendMessage(msg.chat.id,
        `🆔 Your Telegram User ID: \`${msg.from.id}\`\n\nAdd this number to ADMIN_IDS in bot.js to grant access.`,
        { parse_mode: 'Markdown' }
    );
});

// ─────────────────────────────────────────────
// Main message handler — accepts Machine ID
// ─────────────────────────────────────────────
bot.on('message', (msg) => {
    if (!msg.text || msg.text.startsWith('/')) return;

    const userId = msg.from.id;
    const chatId = msg.chat.id;

    if (!isAdmin(userId)) {
        return bot.sendMessage(chatId,
            `⛔ *Access Denied*\n\nYour ID: \`${userId}\``,
            { parse_mode: 'Markdown' }
        );
    }

    const input = msg.text.trim().toUpperCase().replace(/\s/g, '');

    if (!isValidMachineId(input)) {
        return bot.sendMessage(chatId,
            `❌ *Invalid Machine ID*\n\n` +
            `Must be exactly *16 uppercase hex characters* (0–9, A–F).\n\n` +
            `You sent: \`${input}\` _(${input.length} chars)_\n\n` +
            `Ask the user to run machineId.js and share the result.`,
            { parse_mode: 'Markdown' }
        );
    }

    const licenseKey = encrypt(input);

    bot.sendMessage(chatId,
        `✅ *License Key Generated*\n\n` +
        `📋 *Machine ID:*\n\`${input}\`\n\n` +
        `🔑 *License Key* _(tap to copy):_`,
        { parse_mode: 'Markdown' }
    );

    // Key sent alone for easy tap-to-copy on mobile
    bot.sendMessage(chatId, `\`${licenseKey}\``, { parse_mode: 'Markdown' });
});

// ─────────────────────────────────────────────
// Error handling
// ─────────────────────────────────────────────
bot.on('polling_error', (err) => console.error('Polling error:', err.message));
bot.on('error', (err) => console.error('Bot error:', err.message));

console.log('🤖 NREGA eKYC License Bot is running...');
if (ADMIN_IDS.length > 0) {
    console.log('👮 Authorized admin IDs:', ADMIN_IDS.join(', '));
} else {
    console.warn('⚠️  WARNING: No ADMIN_IDS configured — bot is open to everyone!');
}
