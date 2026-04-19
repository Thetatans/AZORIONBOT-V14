const {
  SlashCommandBuilder,
  EmbedBuilder,
  PermissionFlagsBits,
} = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("terminar-sorteo")
    .setDescription("Termina un sorteo y elige al ganador.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageEvents)
    .addStringOption((option) =>
      option
        .setName("id")
        .setDescription(
          "ID del mensaje del sorteo (aparece en el footer del embed)"
        )
        .setRequired(true)
    ),

  async run(client, interaction) {
    const mensajeId = interaction.options.getString("id");

    // Verificar si existe el sorteo
    if (!client.sorteos || !client.sorteos.has(mensajeId)) {
      return await interaction.reply({
        content:
          "❌ No se encontró ningún sorteo activo con ese ID. Asegúrate de copiar el ID correcto del footer del embed del sorteo.",
        ephemeral: true,
      });
    }

    const sorteo = client.sorteos.get(mensajeId);

    if (!sorteo.activo) {
      return await interaction.reply({
        content: "❌ Este sorteo ya ha terminado.",
        ephemeral: true,
      });
    }

    try {
      const canal = await interaction.guild.channels.fetch(sorteo.canalId);
      const mensajeSorteo = await canal.messages.fetch(sorteo.mensajeId);
      const reaccion = mensajeSorteo.reactions.cache.get(sorteo.emoji);

      if (!reaccion) {
        return await interaction.reply({
          content: "❌ No se pudo obtener las reacciones del sorteo.",
          ephemeral: true,
        });
      }

      // Obtener usuarios que reaccionaron
      const usuarios = await reaccion.users.fetch();
      const participantes = usuarios.filter((user) => !user.bot);

      if (participantes.size === 0) {
        return await interaction.reply({
          content:
            "❌ No hay participantes en este sorteo. Nadie reaccionó para participar.",
          ephemeral: true,
        });
      }

      // Seleccionar ganadores aleatorios
      const ganadoresArray = [];
      const participantesArray = Array.from(participantes.values());

      for (let i = 0; i < Math.min(sorteo.ganadores, participantesArray.length); i++) {
        const indiceAleatorio = Math.floor(
          Math.random() * participantesArray.length
        );
        const ganador = participantesArray.splice(indiceAleatorio, 1)[0];
        ganadoresArray.push(ganador);
      }

      // Marcar sorteo como inactivo
      sorteo.activo = false;
      client.sorteos.set(mensajeId, sorteo);

      // Actualizar el embed del sorteo
      const embedOriginal = mensajeSorteo.embeds[0];
      const embedTerminado = EmbedBuilder.from(embedOriginal)
        .setTitle(`🎊 SORTEO FINALIZADO: ${sorteo.premio}`)
        .setColor("Red")
        .setDescription(
          embedOriginal.description +
          `\n\n**🏆 GANADOR(ES):**\n` +
          ganadoresArray.map((g) => `• ${g.toString()}`).join("\n") +
          `\n\n**Total de participantes:** ${participantes.size}`
        );

      await mensajeSorteo.edit({ embeds: [embedTerminado] });

      // Anunciar ganadores en el canal
      const embedGanadores = new EmbedBuilder()
        .setTitle("🎉 ¡SORTEO FINALIZADO!")
        .setDescription(
          `**Premio:** ${sorteo.premio}\n\n` +
            `**Ganador(es):**\n` +
            ganadoresArray.map((g) => `🏆 ${g.toString()}`).join("\n") +
            `\n\n**Total de participantes:** ${participantes.size}\n` +
            `**Organizado por:** <@${sorteo.organizador}>`
        )
        .setColor("Gold")
        .setTimestamp();

      await interaction.channel.send({
        content: ganadoresArray.map((g) => g.toString()).join(", "),
        embeds: [embedGanadores],
      });

      await interaction.reply({
        content: `✅ Sorteo finalizado exitosamente. ¡Felicidades a los ganadores!`,
        ephemeral: true,
      });
    } catch (error) {
      console.error(error);
      await interaction.reply({
        content:
          "❌ Ocurrió un error al terminar el sorteo. Asegúrate de que el ID sea correcto.",
        ephemeral: true,
      });
    }
  },
};
