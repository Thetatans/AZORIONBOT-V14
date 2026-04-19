const {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
} = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("panel-ticket-azorion")
    .setDescription("Genera el panel de tickets."),

  /**
   *
   * @param {import("discord.js").Client<true>} client
   * @param {import("discord.js").ChatInputCommandInteraction<"cached">} interaction
   */

  async run(client, interaction) {
    const embed = new EmbedBuilder()
      .setTitle("🎫 Sistema de Tickets - Azorion")
      .setDescription("¡Selecciona una categoría del menú de abajo para crear un ticket!")
      .setColor("Blurple")
      .setFooter({
        text: client.user.tag,
        iconURL: client.user.displayAvatarURL(),
      });

    const selectMenu = new StringSelectMenuBuilder()
      .setCustomId("seleccionar-categoria-ticket")
      .setPlaceholder("Selecciona una categoría...")
      .addOptions(
        new StringSelectMenuOptionBuilder()
          .setLabel("Soporte General")
          .setDescription("¿Tienes dudas? ¡Te ayudamos!")
          .setValue("soporte")
          .setEmoji("❓"),
        new StringSelectMenuOptionBuilder()
          .setLabel("Reportar Jugador")
          .setDescription("Reporta comportamiento incorrecto")
          .setValue("reporte")
          .setEmoji("🚨"),
        new StringSelectMenuOptionBuilder()
          .setLabel("Reportar Bug")
          .setDescription("Informa de errores en el servidor")
          .setValue("bug")
          .setEmoji("🐛"),
        new StringSelectMenuOptionBuilder()
          .setLabel("Problemas de Compras")
          .setDescription("¿Tienes problemas con una compra?")
          .setValue("compras")
          .setEmoji("💰"),
        new StringSelectMenuOptionBuilder()
          .setLabel("Apelación de Baneo")
          .setDescription("¿Crees que tu baneo fue injusto?")
          .setValue("apelacion")
          .setEmoji("⚖️"),
        new StringSelectMenuOptionBuilder()
          .setLabel("Recuperar Contraseña")
          .setDescription("¿Olvidaste tu contraseña?")
          .setValue("contrasena")
          .setEmoji("🔐"),
        new StringSelectMenuOptionBuilder()
          .setLabel("Problemas con VPN")
          .setDescription("¿Tienes problemas de conexión?")
          .setValue("vpn")
          .setEmoji("🌐")
      );

    const row = new ActionRowBuilder().addComponents(selectMenu);

    await interaction.channel.send({
      embeds: [embed],
      components: [row],
    });

    await interaction.reply({
      content: ":white_check_mark: | Se ha enviado el panel de tickets correctamente.",
      ephemeral: true,
    });
  },
};
