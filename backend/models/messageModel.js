const { Schema, model } = require("mongoose");
const { CHAT_SIDES, CHAT_LIMITS } = require("./conversationModel");

const messageSchema = new Schema(
  {
    conversationId: { type: Schema.Types.ObjectId, ref: "conversations", required: true },
    // Qui parle, d'après la session (jamais d'après le corps de la requête).
    senderRole: { type: String, enum: CHAT_SIDES, required: true },
    senderId: { type: Schema.Types.ObjectId, required: true },
    text: { type: String, required: true, trim: true, minlength: 1, maxlength: CHAT_LIMITS.MESSAGE_MAX },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// Historique d'une conversation, du plus récent au plus ancien (pagination par _id).
messageSchema.index({ conversationId: 1, _id: -1 });
// Limite d'envoi : messages récents d'un même expéditeur.
messageSchema.index({ senderId: 1, createdAt: -1 });

const Messages = model("messages", messageSchema);
module.exports = Messages;
