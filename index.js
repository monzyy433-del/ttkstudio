const { Client, GatewayIntentBits, EmbedBuilder, PermissionsBitField } = require('discord.js');
const fs = require('fs');

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

// Configure via environment variables to avoid leaking your token to GitHub
const TOKEN = process.env.DISCORD_TOKEN;
const CHANNEL_ID = process.env.CHANNEL_ID;
if (!TOKEN) {
  console.error('ERROR: DISCORD_TOKEN environment variable is not set.');
  process.exit(1);
}

// load data (support legacy array -> convert to { requests, done })
let storage = { requests: [], done: [] };
if (fs.existsSync('./data.json')) {
  try {
    const raw = JSON.parse(fs.readFileSync('./data.json'));
    if (Array.isArray(raw)) {
      storage.requests = raw;
      storage.done = [];
    } else {
      storage.requests = raw.requests || [];
      storage.done = raw.done || [];
    }
  } catch (err) {
    console.error('Gagal membaca data.json:', err);
  }
}

client.once('ready', async () => {
  console.log(`Login sebagai ${client.user.tag}`);

  await client.application.commands.set([
    {
      name: "req",
      description: "Request lagu",
      options: [
        {
          name: "judul",
          type: 3,
          description: "Judul lagu (1 kata)",
          required: true
        },
        {
          name: "link",
          type: 3,
          description: "Link lagu",
          required: true
        }
      ]
    },
    {
      name: "list",
      description: "Lihat semua request lagu"
    }
    ,
    {
      name: "done",
      description: "Tandai request sebagai selesai (admin)",
      options: [
        {
          name: "judul",
          type: 3,
          description: "Judul lagu (1 kata)",
          required: true
        }
      ]
    }
    ,
    {
      name: "doneall",
      description: "Tandai semua request sebagai selesai (admin)"
    }
  ]);
});

client.on('interactionCreate', async interaction => {
  if (!interaction.isChatInputCommand()) return;

  // ========================
  // COMMAND /req
  // ========================
  if (interaction.commandName === 'req') {
    let judul = interaction.options.getString('judul').toLowerCase();
    let link = interaction.options.getString('link');

    if (judul.includes(" ")) {
      return interaction.reply("❌ Judul harus 1 kata saja");
    }

    // cek di requests aktif atau history done
    if (storage.requests.some(item => item.judul === judul) || storage.done.some(item => item.judul === judul)) {
      return interaction.reply(`❌ "${judul}" sudah pernah masuk sebelumnya`);
    }

    const newData = { judul, link, user: interaction.user.tag, requestedAt: new Date().toISOString() };
    storage.requests.push(newData);
    fs.writeFileSync('./data.json', JSON.stringify(storage, null, 2));

    const channel = await client.channels.fetch(CHANNEL_ID);
    if (channel) {
      const embed = new EmbedBuilder()
        .setTitle('📥 Request Baru')
        .addFields(
          { name: '🎵 Judul', value: judul, inline: true },
          { name: '🔗 Link', value: link, inline: true },
          { name: '👤 Peminta', value: interaction.user.tag, inline: true }
        )
        .setTimestamp();
      channel.send({ embeds: [embed] });
    }

    interaction.reply(`${interaction.user} ✅ Permintaan "${judul}" berhasil dimasukkan. Join ke map untuk menikmati.`);
  }

  // ========================
  // COMMAND /list
  // ========================
  if (interaction.commandName === 'list') {
    if (storage.requests.length === 0) {
      return interaction.reply("📭 Belum ada request lagu");
    }

    const max = 30; // tampilkan maksimal 30
    const shown = storage.requests.slice(0, max);
    const description = shown.map((item, i) => {
      const linkPart = item.link ? ` - [link](${item.link})` : '';
      return `**${i + 1}.** 🎵 **${item.judul}**${linkPart} — 👤 ${item.user}`;
    }).join('\n');

    const embed = new EmbedBuilder()
      .setTitle(`📜 List Request (Max ${max})`)
      .setDescription(description)
      .setFooter({ text: `Total aktif: ${storage.requests.length}` })
      .setTimestamp();

    interaction.reply({ embeds: [embed] });
  }

  // ========================
  // COMMAND /done (admin)
  // ========================
  if (interaction.commandName === 'done') {
    const judul = interaction.options.getString('judul').toLowerCase();

    // cek permission admin
    const memberPerms = interaction.member.permissions;
    if (!memberPerms || !memberPerms.has(PermissionsBitField.Flags.Administrator)) {
      return interaction.reply('❌ Hanya admin yang dapat menggunakan perintah ini');
    }

    const idx = storage.requests.findIndex(item => item.judul === judul);
    if (idx === -1) {
      return interaction.reply(`❌ Judul "${judul}" tidak ditemukan di list aktif`);
    }

    const [removed] = storage.requests.splice(idx, 1);
    const doneEntry = Object.assign({}, removed, { doneBy: interaction.user.tag, doneAt: new Date().toISOString() });
    storage.done.push(doneEntry);
    fs.writeFileSync('./data.json', JSON.stringify(storage, null, 2));

    // kirim notifikasi ke channel
    const channel = await client.channels.fetch(CHANNEL_ID);
    if (channel) {
      const embed = new EmbedBuilder()
        .setTitle('✅ Request Selesai')
        .setDescription(`🎵 **${removed.judul}** telah ditandai selesai oleh **${interaction.user.tag}**`)
        .addFields(
          { name: 'Peminta', value: removed.user || 'Unknown', inline: true },
          { name: 'Link', value: removed.link || 'Tidak ada', inline: true }
        )
        .setTimestamp();
      channel.send({ embeds: [embed] });
    }

    interaction.reply(`✅ "${removed.judul}" telah dihapus dari list dan disimpan sebagai selesai`);
  }

  // ========================
  // COMMAND /doneall (admin) - tandai semua sebagai selesai
  // ========================
  if (interaction.commandName === 'doneall') {
    const memberPerms = interaction.member.permissions;
    if (!memberPerms || !memberPerms.has(PermissionsBitField.Flags.Administrator)) {
      return interaction.reply('❌ Hanya admin yang dapat menggunakan perintah ini');
    }

    if (storage.requests.length === 0) {
      return interaction.reply('ℹ️ Tidak ada request aktif untuk dipindahkan');
    }

    const moved = storage.requests.map(item => ({ ...item, doneBy: interaction.user.tag, doneAt: new Date().toISOString() }));
    storage.done.push(...moved);
    const count = moved.length;
    storage.requests = [];
    fs.writeFileSync('./data.json', JSON.stringify(storage, null, 2));

    const channel = await client.channels.fetch(CHANNEL_ID);
    if (channel) {
      const embed = new EmbedBuilder()
        .setTitle('✅ Semua Request Selesai')
        .setDescription(`Semua request aktif telah ditandai selesai oleh **${interaction.user.tag}**. Jumlah: **${count}**`)
        .setTimestamp();
      channel.send({ embeds: [embed] });
    }

    interaction.reply(`✅ Berhasil menandai semua (${count}) request sebagai selesai`);
  }
});

client.login(TOKEN);