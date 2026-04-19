const {
  SlashCommandBuilder,
  EmbedBuilder,
  PermissionFlagsBits,
} = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("crear-sorteo")
    .setDescription("Crea un nuevo sorteo.")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageEvents)
    .addStringOption((option) =>
      option
        .setName("premio")
        .setDescription("Selecciona el premio del sorteo")
        .setRequired(true)
        .addChoices(
          { name: "🏆 Rango GOD", value: "Rango GOD" },
          { name: "⚔️ Rango TITAN", value: "Rango TITAN" },
          { name: "🛡️ Rango HERO", value: "Rango HERO" },
          { name: "⭐ Rango VIP", value: "Rango VIP" },
          { name: "🎫 Battle Pass Premium", value: "Battle Pass Premium" }
        )
    )
    .addStringOption((option) =>
      option
        .setName("descripcion")
        .setDescription("Descripción opcional del sorteo")
        .setRequired(false)
    )
    .addIntegerOption((option) =>
      option
        .setName("ganadores")
        .setDescription("Número de ganadores (por defecto 1)")
        .setMinValue(1)
        .setMaxValue(10)
        .setRequired(false)
    ),

  async run(client, interaction) {
    const premio = interaction.options.getString("premio");
    const descripcion =
      interaction.options.getString("descripcion") ||
      "¡Participa y gana este increíble premio!";
    const numGanadores = interaction.options.getInteger("ganadores") || 1;

    const emojiReaccion = "🎉";

    const embedSorteo = new EmbedBuilder()
      .setTitle(`🎊 SORTEO: ${premio}`)
      .setDescription(
        `${descripcion}\n\n` +
          `**Premio:** ${premio}\n` +
          `**Ganadores:** ${numGanadores}\n` +
          `**Organizado por:** ${interaction.user.toString()}\n\n` +
          `Reacciona con ${emojiReaccion} para participar!`
      )
      .setColor("Gold");

    // Enviar el sorteo
    const mensajeSorteo = await interaction.channel.send({
      embeds: [embedSorteo],
    });

    // Agregar reacción
    await mensajeSorteo.react(emojiReaccion);

    // Actualizar el embed con el ID del mensaje
    const embedActualizado = EmbedBuilder.from(embedSorteo).setFooter({
      text: `ID: ${mensajeSorteo.id}`,
      iconURL: interaction.guild.iconURL({ dynamic: true }),
    });

    await mensajeSorteo.edit({ embeds: [embedActualizado] });

    // Guardar el sorteo
    client.sorteos = client.sorteos || new Map();
    client.sorteos.set(mensajeSorteo.id, {
      mensajeId: mensajeSorteo.id,
      canalId: interaction.channel.id,
      premio: premio,
      ganadores: numGanadores,
      organizador: interaction.user.id,
      emoji: emojiReaccion,
      activo: true,
    });

    // Responder al comando (ephemeral)
    await interaction.reply({
      content: "✅ Sorteo creado correctamente.",
      ephemeral: true,
    });
  },
};
