const {
  Client,
  GatewayIntentBits,
  Partials,
  Collection,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  OverwriteType,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
} = require("discord.js");
const fs = require("fs");
const config = require("../config.json");
const discordTranscripts = require("discord-html-transcripts");

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.DirectMessages,
  ],
  partials: [
    Partials.Channel,
    Partials.Message,
    Partials.User,
  ],
});

// Hacer config disponible globalmente para los comandos
client.config = config;

client.slashCommands = new Collection();
const slashCommandsFiles = fs
  .readdirSync("./src/slashCommands")
  .filter((file) => file.endsWith("js"));

// Comandos que pueden usar los miembros (sin restricción)
const comandosPublicos = ["rank", "ranktop"];

for (const file of slashCommandsFiles) {
  const slash = require(`./slashCommands/${file}`);
  client.slashCommands.set(slash.data.name, slash);
}

client.on("clientReady", async () => {
  console.log(`¡Listo como ${client.user.tag}!`);

  // Registrar comandos slash en Discord
  const commands = client.slashCommands.map((cmd) => cmd.data.toJSON());
  await client.application.commands.set(commands);
  console.log(`✅ ${commands.length} comandos registrados.`);
});


// Función para crear modales según la categoría
function crearModal(categoria) {
  const modales = {
    soporte: {
      titulo: "Soporte General",
      campos: [
        { id: "nick", label: "Nick del jugador", placeholder: "Tu nick en el servidor", requerido: true },
        { id: "duda", label: "¿Cuál es tu duda?", placeholder: "Describe tu consulta", requerido: true, estilo: TextInputStyle.Paragraph },
      ],
    },
    reporte: {
      titulo: "Reportar Jugador",
      campos: [
        { id: "nombre", label: "Nombre del jugador", placeholder: "Nick del jugador a reportar", requerido: true },
        { id: "reporte", label: "Reporte", placeholder: "Describe lo que hizo el jugador", requerido: true, estilo: TextInputStyle.Paragraph },
        { id: "motivo", label: "¿Por qué lo reportas?", placeholder: "Explica el motivo del reporte", requerido: true, estilo: TextInputStyle.Paragraph },
      ],
    },
    bug: {
      titulo: "Reportar Bug",
      campos: [
        { id: "¿Cual es tu nick?", label: "Nick del jugador", placeholder: "Tu nick en el servidor", requerido: true },
       
        { id: "bug", label: "¿Cuál fue el bug?", placeholder: "Describe el bug encontrado", requerido: true, estilo: TextInputStyle.Paragraph },
      ],
    },
    compras: {
      titulo: "Problemas de Compras",
      campos: [
        { id: "nick", label: "Nick del jugador", placeholder: "Tu nick en el servidor", requerido: true },
        { id: "tebex", label: "ID de la compra (Tebex)", placeholder: "Ej: TEB-12345678", requerido: true },
        { id: "problema", label: "¿Qué pasó con tu compra?", placeholder: "Describe el problema con tu compra", requerido: true, estilo: TextInputStyle.Paragraph },
      ],
    },
    apelacion: {
      titulo: "Apelación de Baneo",
      campos: [
        { id: "nick", label: "Nick del jugador", placeholder: "Tu nick en el servidor", requerido: true },
        { id: "banneador", label: "¿Quién te baneó?", placeholder: "Nombre del staff que te baneó", requerido: true },
        { id: "razon", label: "¿Por qué te banearon?", placeholder: "Motivo del baneo", requerido: true, estilo: TextInputStyle.Paragraph },
        { id: "injusto", label: "¿Por qué fue injusto?", placeholder: "Explica por qué crees que fue injusto", requerido: true, estilo: TextInputStyle.Paragraph },
      ],
    },
    contrasena: {
      titulo: "Recuperar Contraseña",
      campos: [
        { id: "nick", label: "Nick del jugador", placeholder: "Tu nick en el servidor", requerido: true },
        { id: "razon", label: "¿Por qué olvidaste tu contraseña?", placeholder: "Explica la situación", requerido: true, estilo: TextInputStyle.Paragraph },
      ],
    },
    vpn: {
      titulo: "Problemas con VPN",
      campos: [
        { id: "nick", label: "Nick del jugador", placeholder: "Tu nick en el servidor", requerido: true },
      ],
    },
  };

  const config = modales[categoria];
  if (!config) return null;

  const modal = new ModalBuilder()
    .setCustomId(`modal-ticket-${categoria}`)
    .setTitle(config.titulo);

  const rows = config.campos.map((campo) => {
    const input = new TextInputBuilder()
      .setCustomId(campo.id)
      .setLabel(campo.label)
      .setPlaceholder(campo.placeholder)
      .setRequired(campo.requerido)
      .setStyle(campo.estilo || TextInputStyle.Short);

    return new ActionRowBuilder().addComponents(input);
  });

  modal.addComponents(rows);
  return modal;
}

client.on("interactionCreate", async (interaction) => {
  // Manejar comandos slash
  if (interaction.isChatInputCommand()) {
    const slashCommand = client.slashCommands.get(interaction.commandName);

    if (!slashCommand) return;

    // Verificar permisos para comandos no públicos
    const comandosPublicos = ["rank", "ranktop", "ip"];
    if (!comandosPublicos.includes(interaction.commandName)) {
      // Solo administración puede usar estos comandos
      if (!interaction.member.roles.cache.has(config["administracion-group"])) {
        return await interaction.reply({
          content: "❌ No tienes permisos para usar este comando. Solo el equipo de administración puede usarlo.",
          ephemeral: true,
        });
      }
    }

    try {
      await slashCommand.run(client, interaction);
    } catch (e) {
      console.error(e);
    }
  }

  // Manejar select menu de categorías
  if (interaction.isStringSelectMenu()) {
    if (interaction.customId === "seleccionar-categoria-ticket") {
      const categoria = interaction.values[0];
      const modal = crearModal(categoria);

      if (modal) {
        await interaction.showModal(modal);
      }
    }
  }

  // Manejar modales (submit)
  if (interaction.isModalSubmit()) {
    if (interaction.customId.startsWith("modal-ticket-")) {
      const categoria = interaction.customId.replace("modal-ticket-", "");
      const everyone = interaction.guild.roles.cache.find(
        (rol) => rol.name === "@everyone"
      );

      // Verificar si el usuario ya tiene un ticket abierto
      const categoriaTickets = interaction.guild.channels.cache.get(config.ticketsCategoryId);
      if (categoriaTickets) {
        const ticketsExistentes = categoriaTickets.children.cache.filter((canal) => {
          const permisos = canal.permissionOverwrites.cache.get(interaction.user.id);
          return permisos && permisos.allow.has("ViewChannel");
        });

        if (ticketsExistentes.size > 0) {
          const ticketExistente = ticketsExistentes.first();
          return await interaction.reply({
            content: `❌ Ya tienes un ticket abierto: ${ticketExistente.toString()}\n\nPor favor, cierra tu ticket actual antes de crear uno nuevo.`,
            ephemeral: true,
          });
        }
      }

      // Crear el canal de ticket
      const channel = await interaction.guild.channels.create({
        name: `ticket-${categoria}-${interaction.user.username}`.substring(0, 100),
        parent: config.ticketsCategoryId,
        permissionOverwrites: [
          {
            id: everyone.id,
            deny: ["ViewChannel", "SendMessages"],
          },
          {
            id: interaction.user.id,
            allow: ["ViewChannel", "SendMessages", "AttachFiles"],
          },
        ],
      });

      // Recopilar datos del modal
      const datos = {};
      interaction.fields.fields.forEach((field) => {
        datos[field.customId] = field.value;
      });

      // Crear embed con la información del ticket
      const embedTicket = new EmbedBuilder()
        .setAuthor({
          name: `${interaction.user.tag} ha creado un ticket.`,
          iconURL: interaction.user.displayAvatarURL({ forceStatic: false }),
        })
        .setColor("Blurple")
        .setDescription(`**Categoría:** ${categoria.toUpperCase()}`)
        .setTimestamp();

      // Añadir campos según la categoría
      const camposCategoria = {
        soporte: [
          { name: "Nick", value: datos.nick || "No especificado", inline: true },
          { name: "Duda", value: datos.duda || "No especificado", inline: false },
        ],
        reporte: [
          { name: "Jugador Reportado", value: datos.nombre || "No especificado", inline: true },
          { name: "Reporte", value: datos.reporte || "No especificado", inline: false },
          { name: "Motivo", value: datos.motivo || "No especificado", inline: false },
        ],
        bug: [
          { name: "Nick", value: datos.nick || "No especificado", inline: true },
          { name: "Bug Reportado", value: datos.bug || "No especificado", inline: false },
        ],
        compras: [
          { name: "Nick", value: datos.nick || "No especificado", inline: true },
          { name: "ID Tebex", value: datos.tebex || "No especificado", inline: true },
          { name: "Problema", value: datos.problema || "No especificado", inline: false },
        ],
        apelacion: [
          { name: "Nick", value: datos.nick || "No especificado", inline: true },
          { name: "Baneado por", value: datos.banneador || "No especificado", inline: true },
          { name: "Razón del baneo", value: datos.razon || "No especificado", inline: false },
          { name: "¿Por qué fue injusto?", value: datos.injusto || "No especificado", inline: false },
        ],
        contrasena: [
          { name: "Nick", value: datos.nick || "No especificado", inline: true },
          { name: "Situación", value: datos.razon || "No especificado", inline: false },
        ],
        vpn: [
          { name: "Nick", value: datos.nick || "No especificado", inline: true },
          { name: "Problema", value: "Problemas de conexión/VPN", inline: false },
        ],
      };

      const campos = camposCategoria[categoria] || [];
      embedTicket.addFields(campos);

      const rowTicket = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId("cerrar-ticket")
          .setLabel("Cerrar Ticket")
          .setStyle(ButtonStyle.Danger)
      );

      await channel.send({
        content: `${interaction.user.toString()} <@\u0026${config["moderacion-group"]}>`,
        embeds: [embedTicket],
        components: [rowTicket],
      });

      // Mensaje de bienvenida
      const embedBienvenida = new EmbedBuilder()
        .setColor("Green")
        .setDescription(`👋 ¡Bienvenido ${interaction.user.toString()}!\n\nUn miembro del equipo de moderación <@\u0026${config["moderacion-group"]}> te atenderá en breve.\n\nPor favor, ten paciencia y no crees tickets adicionales.`);

      await channel.send({ embeds: [embedBienvenida] });

      await interaction.reply({
        content: `¡Tu ticket ha sido creado correctamente! ${channel.toString()}`,
        ephemeral: true,
      });
    }
  }

  // Manejar botones
  if (interaction.isButton()) {
    if (interaction.customId === "crear-ticket") {
      // Este botón ya no se usa, pero lo mantengo por compatibilidad
      const everyone = interaction.guild.roles.cache.find(
        (rol) => rol.name === "@everyone"
      );

      interaction.guild.channels
        .create({
          name: `ticket-${interaction.user.username}`,
          parent: config.ticketsCategoryId,
          permissionOverwrites: [
            {
              id: everyone.id,
              deny: ["ViewChannel", "SendMessages"],
            },
            {
              id: interaction.user.id,
              allow: ["ViewChannel", "SendMessages", "AttachFiles"],
            },
          ],
        })
        .then((channel) => {
          interaction.reply({
            content: `¡Tu ticket ha sido creado correctamente! ${channel.toString()}`,
            ephemeral: true,
          });

          const embedTicket = new EmbedBuilder()
            .setAuthor({
              name: `${interaction.user.tag} ha creado un ticket.`,
              iconURL: interaction.user.displayAvatarURL({
                forceStatic: false,
              }),
            })
            .setColor("Blurple")
            .setDescription("Espera a que un moderador te responda.")
            .setTimestamp();

          const rowTicket = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
              .setCustomId("cerrar-ticket")
              .setLabel("Cerrar Ticket")
              .setStyle(ButtonStyle.Danger)
          );

          channel.send({
            content: interaction.user.toString(),
            embeds: [embedTicket],
            components: [rowTicket],
          });
        });
    }
    if (interaction.customId === "cerrar-ticket") {
      // Verificar si el usuario tiene el rol de administración
      if (!interaction.member.roles.cache.has(config["administracion-group"])) {
        return await interaction.reply({
          content: "❌ No tienes permisos para cerrar tickets. Solo el equipo de administración puede hacerlo.",
          ephemeral: true,
        });
      }

      await interaction.deferUpdate();

      const usuario = interaction.channel.permissionOverwrites.cache.find(
        (permisos) => permisos.type !== OverwriteType.Role
      );

      await interaction.channel.permissionOverwrites.edit(usuario.id, {
        ViewChannel: false,
        SendMessages: false,
      });

      const embedTicketCerrado = new EmbedBuilder()
        .setColor("Red")
        .setDescription(
          `\`\`\`El ticket fue cerrado por ${interaction.user.tag}\`\`\``
        )
        .setTimestamp();

      const rowTicketCerrado = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId("eliminar-ticket")
          .setLabel("Eliminar Ticket")
          .setStyle(ButtonStyle.Danger)
          .setEmoji("🗑️"),

        new ButtonBuilder()
          .setCustomId("transcript")
          .setLabel("Transcript")
          .setStyle(ButtonStyle.Secondary)
      );

      interaction.channel.send({
        embeds: [embedTicketCerrado],
        components: [rowTicketCerrado],
      });

      await interaction.message.delete();
    }
    if (interaction.customId === "eliminar-ticket") {
      await interaction.reply({
        content: "El ticket será cerrado en **5 segundos**.",
        ephemeral: true,
      });

      await interaction.message.delete();

      setTimeout(async function () {
        await interaction.channel.delete();
      }, 5000);
    }
    if (interaction.customId === "transcript") {
      interaction.reply(
        "El transcript está siendo generado. Espera un momento."
      );

      const attachment = await discordTranscripts.createTranscript(
        interaction.channel
      );

      interaction.channel.send({ files: [attachment] });
    }
  }
});

// Evento de bienvenida para nuevos miembros
client.on("guildMemberAdd", async (member) => {
  // Asignar autorol automáticamente
  try {
    await member.roles.add(config["autorol"]);
  } catch (error) {
    console.error("Error al asignar autorol:", error);
  }

  const bienvenidasChannel = member.guild.channels.cache.get(config["bienvenidas-channel"]);
  if (!bienvenidasChannel) return;

  const embedBienvenida = new EmbedBuilder()
    .setTitle(`¡Bienvenido a Azorion Network!`)
    .setDescription(
      `👋 ¡Hola ${member.toString()}!

      Gracias por unirte a **Azorion Network**. Esperamos que disfrutes tu estancia.

      📜 Por favor, revisa las reglas en <#${config["reglas-channel"]}>

      ⁉️ ¿Tienes alguna duda? Visita <#${config["dudas-channel"]}> para preguntar tus dudas

      🎫 ¿Necesitas soporte? Visita <#${config["tickets-group"]}> para resolver cualquier problema>`
    )
    .setColor("Blurple")
    .setThumbnail(member.user.displayAvatarURL({ dynamic: true, size: 256 }));

  await bienvenidasChannel.send({
    content: `${member.toString()}`,
    embeds: [embedBienvenida],
  });
});

// Evento para el sistema de sugerencias
client.on("messageCreate", async (message) => {
  // Ignorar mensajes del bot, mensajes privados y mensajes que no sean en el canal de sugerencias
  if (message.author.bot) return;
  if (message.channel.type !== 0) return; // Solo canales de texto del servidor
  if (message.channel.id !== config["sugerencias-channel"]) return;

  try {
    // Borrar el mensaje original del usuario
    await message.delete();

    // Crear el embed de la sugerencia
    const embedSugerencia = new EmbedBuilder()
      .setAuthor({
        name: `Sugerencia de ${message.author.tag}`,
        iconURL: message.author.displayAvatarURL({ dynamic: true }),
      })
      .setDescription(message.content || "Sin contenido")
      .setColor("Blurple")
      .setThumbnail(message.author.displayAvatarURL({ dynamic: true, size: 256 }))
      .setTimestamp()
      .setFooter({
        text: `ID del usuario: ${message.author.id}`,
      });

    // Enviar el embed
    const mensajeSugerencia = await message.channel.send({
      embeds: [embedSugerencia],
    });

    // Agregar reacciones
    await mensajeSugerencia.react("✅");
    await mensajeSugerencia.react("❌");

    // Crear un hilo para discusión
    const hilo = await mensajeSugerencia.startThread({
      name: `Opinión: ${message.content.substring(0, 50)}...`,
      autoArchiveDuration: 1440, // 1 día
      reason: `Hilo de discusión para la sugerencia de ${message.author.tag}`,
    });

    // Enviar mensaje inicial en el hilo
    await hilo.send({
      content: `💬 ¡Bienvenidos al hilo de discusión!\n\nAquí pueden opinar sobre la sugerencia de ${message.author.toString()}.\n\nRespeten las opiniones de los demás y mantengan la conversación constructiva.`,
    });
  } catch (error) {
    console.error("Error en el sistema de sugerencias:", error);
  }
});

// Evento para el sistema de niveles (XP por mensaje)
const nivelesPath = require("path").join(__dirname, "../data/niveles.json");
const cooldowns = new Map(); // Cooldowns para evitar spam de XP

client.on("messageCreate", async (message) => {
  // Ignorar mensajes del bot, mensajes privados, y mensajes que no sean en servidor
  if (message.author.bot) return;
  if (message.channel.type !== 0) return;

  const userId = message.author.id;

  // Cooldown de 1 minuto entre mensajes para ganar XP
  if (cooldowns.has(userId)) {
    const tiempoRestante = cooldowns.get(userId) - Date.now();
    if (tiempoRestante > 0) return;
  }

  // Cargar niveles
  let niveles = {};
  if (require("fs").existsSync(nivelesPath)) {
    niveles = JSON.parse(require("fs").readFileSync(nivelesPath, "utf8"));
  }

  // Inicializar usuario si no existe
  if (!niveles[userId]) {
    niveles[userId] = {
      xp: 0,
      nivel: 1,
      mensajes: 0,
    };
  }

  // Dar XP aleatorio entre 15 y 25
  const xpGanado = Math.floor(Math.random() * 11) + 15;
  niveles[userId].xp += xpGanado;
  niveles[userId].mensajes += 1;

  // Verificar si subió de nivel (fórmula: nivel * 100 XP necesarios)
  const xpNecesario = niveles[userId].nivel * 100;
  let nivelSubido = false;
  let nuevoNivel = niveles[userId].nivel;

  while (niveles[userId].xp >= xpNecesario) {
    niveles[userId].nivel += 1;
    niveles[userId].xp = niveles[userId].xp - xpNecesario;
    nivelSubido = true;
    nuevoNivel = niveles[userId].nivel;
  }

  // Notificar subida de nivel
  if (nivelSubido) {
    await message.channel.send(`🎉 ¡Felicidades ${message.author.toString()}! Has subido al nivel **${nuevoNivel}**`);
  }

  // Guardar niveles
  require("fs").writeFileSync(nivelesPath, JSON.stringify(niveles, null, 2));

  // Establecer cooldown (1 minuto)
  cooldowns.set(userId, Date.now() + 60000);
});

client.login(config.token);
