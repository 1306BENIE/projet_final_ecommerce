const { z } = require("zod");
const { CHAT_LIMITS } = require("../models/conversationModel");
const { intParam } = require("./homeSchemas");

const objectId = (message) => z.string({ error: message }).regex(/^[a-f\d]{24}$/i, { error: message });

// POST /api/customer/chat/conversations — le client vient de la session.
const startConversationSchema = z.object({ sellerId: objectId("Boutique invalide") });

// POST …/messages — l'expéditeur vient de la session.
const messageSchema = z.object({
  text: z
    .string({ error: "Écrivez un message" })
    .trim()
    .min(1, { error: "Écrivez un message" })
    .max(CHAT_LIMITS.MESSAGE_MAX, { error: `Le message : ${CHAT_LIMITS.MESSAGE_MAX} caractères maximum` }),
});

// GET …/messages?before=<id du plus ancien message affiché>&limit=30
const messageListQuerySchema = z.object({
  before: objectId("Message de référence invalide").optional(),
  limit: intParam("Messages par page", 1, 50).default(30),
});

module.exports = { startConversationSchema, messageSchema, messageListQuerySchema };
