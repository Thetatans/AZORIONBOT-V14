const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const fs = require("fs");
const path = require("path");

const nivelesPath = path.join(__dirname, "../../data/niveles.json");

function cargarNiveles() {
  if (!fs.existsSync(nivelesPath)) {
    return {};
  }
  return JSON.parse(fs.readFileSync(nivelesPath, "utf8"));
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName("ranktop")
    .setDescription("Muestra el top 20 de usuarios con más nivel."),

  async run(client, interaction) {
    // Verificar que sea en el canal de comandos
    if (interaction.channel.id !== client.config["comandos-channel"]) {
      return await interaction.reply({
        content: `❌ Este comando solo se puede usar en <#${client.config["comandos-channel"]}>.`,
        ephemeral: true,
      });
    }

    const niveles = cargarNiveles();

    // Convertir a array y ordenar por nivel y XP
    const usuariosOrdenados = Object.entries(niveles)
      .map(([userId, data]) => ({
        userId,
        ...data,
      }))
      .sort((a, b) => {
        if (b.nivel !== a.nivel) return b.nivel - a.nivel;
        return b.xp - a.xp;
      })
      .slice(0, 20);

    if (usuariosOrdenados.length === 0) {
      return await interaction.reply({
        content: "❌ No hay datos de niveles aún.",
        ephemeral: true,
      });
    }

    // Separar top 5 y el resto (6-20)
    const top5 = usuariosOrdenados.slice(0, 5);
    const otrosTops = usuariosOrdenados.slice(5, 20);

    // Obtener información del top 5 con medallas
    const top5Lista = await Promise.all(
      top5.map(async (userData, index) => {
        try {
          const usuario = await client.users.fetch(userData.userId);
          const medal = ["🥇", "🥈", "🥉", "🏅", "🎖️"][index];
          return `${medal} **${usuario.username}** - Nivel ${userData.nivel} (${userData.xp} XP)`;
        } catch {
          return null;
        }
      })
    );

    // Obtener información del 6 al 20
    const otrosLista = await Promise.all(
      otrosTops.map(async (userData, index) => {
        try {
          const usuario = await client.users.fetch(userData.userId);
          const posicion = index + 6;
          return `\`${posicion}.\` **${usuario.username}** - Nivel ${userData.nivel}`;
        } catch {
          return null;
        }
      })
    );

    const embed = new EmbedBuilder()
      .setTitle("🏆 Ranking de Niveles")
      .setColor("Gold")
      .setFooter({
        text: `Solicitado por ${interaction.user.tag}`,
        iconURL: interaction.user.displayAvatarURL({ dynamic: true }),
      })
      .setTimestamp();

    // Agregar campo del Top 5
    const top5Filtrado = top5Lista.filter((item) => item !== null);
    if (top5Filtrado.length > 0) {
      embed.addFields({
        name: "⭐ TOP 5",
        value: top5Filtrado.join("\n"),
        inline: false,
      });
    }

    // Agregar campo de otros tops (6-20)
    const otrosFiltrado = otrosLista.filter((item) => item !== null);
    if (otrosFiltrado.length > 0) {
      embed.addFields({
        name: "📊 Otros Tops (6-20)",
        value: otrosFiltrado.join("\n"),
        inline: false,
      });
    }

    await interaction.reply({ embeds: [embed] });
  },
};
