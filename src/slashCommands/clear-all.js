const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ButtonBuilder,
  ButtonStyle,
  ActionRowBuilder,
  ComponentType,
} = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("clear-all")
    .setDescription("Borra TODOS los mensajes del canal (incluyendo antiguos).")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),

  async run(client, interaction) {
    // Botón de confirmación
    const confirmar = new ButtonBuilder()
      .setCustomId("confirmar-clear-all")
      .setLabel("Sí, borrar todo")
      .setStyle(ButtonStyle.Danger);

    const cancelar = new ButtonBuilder()
      .setCustomId("cancelar-clear-all")
      .setLabel("Cancelar")
      .setStyle(ButtonStyle.Secondary);

    const row = new ActionRowBuilder().addComponents(confirmar, cancelar);

    const respuesta = await interaction.reply({
      content: "⚠️ **¿Estás seguro?**\n\nEsta acción borrará **TODOS** los mensajes del canal, incluyendo los muy antiguos. Esta operación puede tardar varios minutos dependiendo de la cantidad de mensajes.",
      components: [row],
      ephemeral: true,
    });

    try {
      const confirmacion = await respuesta.awaitMessageComponent({
        componentType: ComponentType.Button,
        time: 30000, // 30 segundos para responder
      });

      if (confirmacion.customId === "cancelar-clear-all") {
        return await confirmacion.update({
          content: "❌ Operación cancelada.",
          components: [],
        });
      }

      if (confirmacion.customId === "confirmar-clear-all") {
        await confirmacion.update({
          content: "🗑️ Borrando mensajes... Esto puede tardar unos minutos.",
          components: [],
        });

        let totalBorrados = 0;
        let continuar = true;

        // Borrar mensajes en lotes de 100 hasta que no queden más
        while (continuar) {
          const mensajes = await interaction.channel.messages.fetch({ limit: 100 });

          if (mensajes.size === 0) {
            continuar = false;
            break;
          }

          for (const [id, message] of mensajes) {
            try {
              await message.delete();
              totalBorrados++;
              await new Promise(resolve => setTimeout(resolve, 100)); // Pausa para evitar rate limits
            } catch (error) {
              // Ignorar errores individuales y continuar
              continue;
            }
          }
        }

        await interaction.editReply({
          content: `✅ **Limpieza completada**\n\nSe han borrado **${totalBorrados}** mensajes en total.`,
          components: [],
        });
      }
    } catch (error) {
      // Si pasaron 30 segundos sin respuesta
      await interaction.editReply({
        content: "⏰ Tiempo de espera agotado. Operación cancelada.",
        components: [],
      });
    }
  },
};
