const {
  SlashCommandBuilder,
  PermissionFlagsBits,
} = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("clear")
    .setDescription("Borra mensajes del canal.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addIntegerOption((option) =>
      option
        .setName("cantidad")
        .setDescription("Número de mensajes a borrar (1-100)")
        .setRequired(true)
        .setMinValue(1)
        .setMaxValue(100)
    ),

  async run(client, interaction) {
    const cantidad = interaction.options.getInteger("cantidad");

    try {
      // Fetch messages
      const messages = await interaction.channel.messages.fetch({ limit: cantidad });

      let borrados = 0;
      let errores = 0;

      // Borrar mensajes uno por uno (funciona para cualquier edad de mensaje)
      for (const [id, message] of messages) {
        try {
          await message.delete();
          borrados++;
          // Pequeña pausa para evitar rate limits
          await new Promise(resolve => setTimeout(resolve, 100));
        } catch (error) {
          errores++;
          // Si es un error de permisos o mensaje muy antiguo, continuamos
          if (error.code === 10008) {
            // Mensaje ya borrado
            continue;
          }
        }
      }

      const embed = {
        color: 0x00ff00,
        description: `✅ Se han borrado **${borrados}** mensajes.${errores > 0 ? ` (${errores} no se pudieron borrar)` : ''}`,
        footer: {
          text: `Solicitado por ${interaction.user.tag}`,
        },
        timestamp: new Date(),
      };

      await interaction.reply({ embeds: [embed], ephemeral: true });

      // Borrar el mensaje de confirmación después de 5 segundos
      setTimeout(async () => {
        try {
          await interaction.deleteReply();
        } catch (e) {
          // Ignorar error si ya fue borrado
        }
      }, 5000);

    } catch (error) {
      console.error("Error al borrar mensajes:", error);
      await interaction.reply({
        content: "❌ Ocurrió un error al borrar los mensajes. Verifica que tengo permisos suficientes.",
        ephemeral: true,
      });
    }
  },
};
