require('dotenv').config();
const { REST, Routes, SlashCommandBuilder } = require('discord.js');

const clientId = process.env.CLIENT_ID;
const token = process.env.DISCORD_TOKEN;

if (!token) {
  throw new Error('DISCORD_TOKEN environment variable is not set. Copy .env.sample to .env and fill in your token.');
}
if (!clientId) {
  throw new Error('CLIENT_ID environment variable is not set. Copy .env.sample to .env and fill in your client ID.');
}

const commands = [
  new SlashCommandBuilder()
    .setName('req')
    .setDescription('Request lagu')
    .addStringOption(option =>
      option.setName('judul')
        .setDescription('Judul lagu (1 kata)')
        .setRequired(true))
    .addStringOption(option =>
      option.setName('link')
        .setDescription('Link lagu')
        .setRequired(true)),

  new SlashCommandBuilder()
    .setName('list')
    .setDescription('Lihat list request'),
  new SlashCommandBuilder()
    .setName('done')
    .setDescription('Tandai request sebagai selesai (admin)')
    .addStringOption(option =>
      option.setName('judul')
        .setDescription('Judul yang sudah selesai')
        .setRequired(true)),
  new SlashCommandBuilder()
    .setName('doneall')
    .setDescription('Tandai semua request sebagai selesai (admin)'),
  new SlashCommandBuilder()
    .setName('join')
    .setDescription('Bergabung ke voice channel kamu'),
  new SlashCommandBuilder()
    .setName('m')
    .setDescription('Kirim pesan teks ke channel ini')
    .addStringOption(option =>
      option.setName('teks')
        .setDescription('Pesan yang ingin dikirim bot')
        .setRequired(true))
];

// Read token and client id from environment variables
const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

(async () => {
  try {
    console.log('Deploying commands...');
    await rest.put(
      Routes.applicationCommands(clientId),
      { body: commands },
    );
    console.log('Berhasil deploy!');
  } catch (error) {
    console.error(error);
  }
})();
