import React, { useId, useRef, useState } from "react";
import { MESSAGE_MAX } from "../../../store/Reducers/chatReducer";

// Zone de saisie : Entrée envoie, Maj+Entrée va à la ligne.
// onSend(text) renvoie true si le message est parti (le champ est alors vidé).
const ChatComposer = ({ onSend, sending }) => {
  const [text, setText] = useState("");
  const inputRef = useRef(null);
  const id = useId();
  const remaining = MESSAGE_MAX - text.length;
  const empty = text.trim().length === 0;

  const submit = async (event) => {
    event.preventDefault();
    if (empty || sending) return;
    if (await onSend(text.trim())) {
      setText("");
      inputRef.current?.focus();
    }
  };

  const onKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) submit(event);
  };

  return (
    <form onSubmit={submit} className="flex items-start gap-3">
      <div className="flex-1 min-w-0">
        <label htmlFor={`${id}-texte`} className="sr-only">
          Votre message
        </label>
        <textarea
          id={`${id}-texte`}
          ref={inputRef}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={onKeyDown}
          maxLength={MESSAGE_MAX}
          rows={2}
          placeholder="Écrivez votre message…"
          aria-describedby={`${id}-aide`}
          className="w-full resize-none px-3 py-2 border border-slate-700 rounded-md outline-none bg-transparent text-white placeholder:text-indigo-100 focus:border-white"
        />
        <p id={`${id}-aide`} className={`text-xs mt-1 ${remaining < 100 ? "text-amber-200" : "text-indigo-100"}`}>
          {remaining < 100 ? `${remaining} caractères restants` : "Entrée pour envoyer, Maj+Entrée pour aller à la ligne"}
        </p>
      </div>
      <button
        type="submit"
        disabled={empty || sending}
        className="shrink-0 bg-[#06b6d4] hover:shadow-lg hover:shadow-cyan-500/50 font-semibold px-4 h-[40px] rounded-md text-white disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {sending ? "Envoi…" : "Envoyer"}
      </button>
    </form>
  );
};

export default ChatComposer;
