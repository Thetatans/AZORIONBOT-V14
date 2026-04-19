const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("ip")
    .setDescription("Muestra las IPs del servidor de Minecraft."),

  async run(client, interaction) {
    const embed = new EmbedBuilder()
      .setTitle("🎮 Azorion Network - Conexión")
      .setDescription("¡Conéctate a nuestro servidor de Minecraft!")
      .setColor("Green")
      .setThumbnail(client.user.displayAvatarURL({ dynamic: true }))
      .addFields(
        {
          name: "☕ Java Edition",
          value: "**IP:** `ca3.holy.gg:25970`",
          inline: true,
        },
        {
          name: "📱 Bedrock Edition",
          value: "**IP:** `ca3.holy.gg`\n**Puerto:** `25970`",
          inline: true,
        }
      )
      .setFooter({
        text: "¡Te esperamos en el servidor!",
        iconURL: interaction.guild.iconURL({ dynamic: true }),
      })
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  },
};
