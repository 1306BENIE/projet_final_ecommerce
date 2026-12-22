import { useId, useRef, useState } from "react";
import { FiSend } from "react-icons/fi";
import { MESSAGE_MAX } from "../../store/chatSlice";

// Zone de saisie : Entrée envoie, Maj+Entrée va à la ligne.
// onSend(text) renvoie true si le message est parti (le champ est alors vidé).
const MessageComposer = ({ onSend, sending, disabled = false, disabledReason = "" }) => {
  const [text, setText] = useState("");
  const inputRef = useRef(null);
  const counterId = useId();
  const remaining = MESSAGE_MAX - text.length;
  const empty = text.trim().length === 0;

  const submit = async (event) => {
    event.preventDefault();
    if (empty || sending || disabled) return;
    if (await onSend(text.trim())) {
      setText("");
      inputRef.current?.focus();
    }
  };

  const onKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) submit(event);
  };

  if (disabled) {
    return <p className="border-t border-slate-200 bg-slate-50 p-4 text-center text-sm text-slate-600">{disabledReason}</p>;
  }

  return (
    <form onSubmit={submit} className="flex items-end gap-2 border-t border-slate-200 p-3">
      <div className="min-w-0 flex-1">
        <label htmlFor={`${counterId}-texte`} className="sr-only">
          Votre message
        </label>
        <textarea
          id={`${counterId}-texte`}
          ref={inputRef}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={onKeyDown}
          maxLength={MESSAGE_MAX}
          rows={2}
          placeholder="Écrivez votre message…"
          aria-describedby={counterId}
          className="block w-full resize-none rounded-md border border-slate-300 px-3 py-2 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30"
        />
        <p id={counterId} className={`mt-1 text-xs ${remaining < 100 ? "text-amber-700" : "text-slate-500"}`}>
          {remaining < 100 ? `${remaining} caractères restants` : "Entrée pour envoyer, Maj+Entrée pour aller à la ligne"}
        </p>
      </div>
      <button
        type="submit"
        disabled={empty || sending}
        className="mb-6 flex h-11 items-center gap-2 rounded-md bg-brand px-4 font-semibold text-white hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-60"
      >
        <FiSend aria-hidden="true" />
        <span>{sending ? "Envoi…" : "Envoyer"}</span>
      </button>
    </form>
  );
};

export default MessageComposer;
