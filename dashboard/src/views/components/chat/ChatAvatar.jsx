import React from "react";

// Photo (ou initiale) et pastille verte si la personne est en ligne.
const ChatAvatar = ({ name = "?", image = "", online = false, size = "w-[40px] h-[40px]" }) => (
  <span className={`relative inline-flex shrink-0 ${size}`}>
    {image ? (
      <img src={image} alt="" className="w-full h-full rounded-full object-cover border-2 border-white" />
    ) : (
      <span
        aria-hidden="true"
        className="w-full h-full rounded-full border-2 border-white bg-indigo-200 text-indigo-900 font-bold uppercase flex items-center justify-center"
      >
        {name.charAt(0)}
      </span>
    )}
    {online && (
      <span aria-hidden="true" className="absolute right-0 bottom-0 w-[11px] h-[11px] rounded-full bg-green-500 border-2 border-[#6a5fdf]" />
    )}
  </span>
);

export default ChatAvatar;
