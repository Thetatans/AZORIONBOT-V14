const { SlashCommandBuilder, AttachmentBuilder } = require("discord.js");
const { createCanvas, loadImage } = require("@napi-rs/canvas");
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
    .setName("rank")
    .setDescription("Muestra tu tarjeta de nivel.")
    .addUserOption((option) =>
      option
        .setName("usuario")
        .setDescription("Usuario del que quieres ver la tarjeta")
        .setRequired(false)
    ),

  async run(client, interaction) {
    // Verificar que sea en el canal de comandos
    if (interaction.channel.id !== client.config["comandos-channel"]) {
      return await interaction.reply({
        content: `❌ Este comando solo se puede usar en <#${client.config["comandos-channel"]}>.`,
        ephemeral: true,
      });
    }

    await interaction.deferReply();

    const usuario = interaction.options.getUser("usuario") || interaction.user;
    const niveles = cargarNiveles();
    const userId = usuario.id;

    const xp = niveles[userId]?.xp || 0;
    const nivel = niveles[userId]?.nivel || 1;
    const mensajes = niveles[userId]?.mensajes || 0;

    const xpSiguienteNivel = nivel * 100;
    const xpActual = xp % 100;
    const porcentaje = Math.floor((xpActual / xpSiguienteNivel) * 100);

    // Crear canvas
    const ancho = 800;
    const alto = 250;
    const canvas = createCanvas(ancho, alto);
    const ctx = canvas.getContext("2d");

    // Colores
    const colorFondo = "#2d2d2d"; // Gris oscuro
    const colorMargen = "#8b5cf6"; // Morado
    const colorBarraFondo = "#404040";
    const colorBarraProgreso = "#a855f7"; // Morado para la barra
    const colorTexto = "#ffffff";
    const colorTextoSecundario = "#a1a1aa";

    // Dibujar margen/borde morado (más grueso)
    ctx.fillStyle = colorMargen;
    ctx.beginPath();
    ctx.roundRect(0, 0, ancho, alto, 20);
    ctx.fill();

    // Dibujar fondo gris (con margen interior más grande)
    ctx.fillStyle = colorFondo;
    ctx.beginPath();
    ctx.roundRect(12, 12, ancho - 24, alto - 24, 15);
    ctx.fill();

    // Cargar y dibujar avatar circular
    try {
      const avatarUrl = usuario.displayAvatarURL({ extension: "png", size: 256 });
      const avatar = await loadImage(avatarUrl);

      const avatarSize = 140;
      const avatarX = 40;
      const avatarY = (alto - avatarSize) / 2;

      // Crear círculo para el avatar
      ctx.save();
      ctx.beginPath();
      ctx.arc(avatarX + avatarSize / 2, avatarY + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(avatar, avatarX, avatarY, avatarSize, avatarSize);
      ctx.restore();

      // Borde del avatar (morado)
      ctx.strokeStyle = colorMargen;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(avatarX + avatarSize / 2, avatarY + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2);
      ctx.stroke();
    } catch (error) {
      console.error("Error al cargar avatar:", error);
    }

    // Nombre de usuario (texto blanco grande)
    ctx.fillStyle = colorTexto;
    ctx.font = "bold 36px Arial";
    ctx.textAlign = "left";
    ctx.fillText(usuario.username.substring(0, 20), 210, 100);

    // LEVEL + número en la esquina superior derecha (mismo renglón, mismo tamaño)
    const tamañoTexto = 32;

    ctx.fillStyle = colorTextoSecundario;
    ctx.font = `bold ${tamañoTexto}px Arial`;
    ctx.textAlign = "right";
    ctx.fillText("LEVEL", ancho - 60, 60);

    // Medir el texto LEVEL para posicionar el número
    const nivelTexto = nivel.toString();
    ctx.fillStyle = colorMargen; // Color morado para el número
    ctx.font = `bold ${tamañoTexto}px Arial`;
    ctx.fillText(nivelTexto, ancho - 40, 60);

    // Barra de progreso de XP
    const barraX = 210;
    const barraY = 160;
    const barraAncho = 520;
    const barraAlto = 25;

    // Fondo de la barra
    ctx.fillStyle = colorBarraFondo;
    ctx.beginPath();
    ctx.roundRect(barraX, barraY, barraAncho, barraAlto, 12);
    ctx.fill();

    // Progreso de la barra
    const progresoAncho = (barraAncho * porcentaje) / 100;
    if (progresoAncho > 0) {
      ctx.fillStyle = colorBarraProgreso;
      ctx.beginPath();
      ctx.roundRect(barraX, barraY, progresoAncho, barraAlto, 12);
      ctx.fill();
    }

    // Texto XP actual / XP necesario
    ctx.fillStyle = colorTextoSecundario;
    ctx.font = "18px Arial";
    ctx.textAlign = "left";
    ctx.fillText(`${xpActual} / ${xpSiguienteNivel} XP`, barraX, barraY + barraAlto + 25);

    // Porcentaje a la derecha
    ctx.textAlign = "right";
    ctx.fillText(`${porcentaje}%`, barraX + barraAncho, barraY + barraAlto + 25);

    // Generar imagen
    const buffer = canvas.toBuffer("image/png");
    const attachment = new AttachmentBuilder(buffer, { name: "rank.png" });

    await interaction.editReply({ files: [attachment] });
  },
};
