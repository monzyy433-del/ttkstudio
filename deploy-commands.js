require('dotenv').config();
const { REST, Routes, SlashCommandBuilder } = require('discord.js');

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
    .setDescription('Tandai semua request sebagai selesai (admin)')
];

const token = process.env.DISCORD_TOKEN;
const clientId = process.env.CLIENT_ID;
if (!token) {
  console.error('ERROR: DISCORD_TOKEN environment variable is not set.');
  process.exit(1);
}
if (!clientId) {
  console.error('ERROR: CLIENT_ID environment variable is not set.');
  process.exit(1);
}

const rest = new REST({ version: '10' }).setToken(token);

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
