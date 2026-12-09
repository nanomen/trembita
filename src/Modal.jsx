import React, { useEffect, useRef } from "react";
import Icon from "./Icons.jsx";

export default function Modal({ close, children, wide = false, title }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      aria-label={title}
      className={wide ? "wide" : ""}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          const r = e.currentTarget.getBoundingClientRect();
          if (
            e.clientX < r.left ||
            e.clientX > r.right ||
            e.clientY < r.top ||
            e.clientY > r.bottom
          )
            close();
        }
      }}
    >
      <button className="close" aria-label="Закрыть" onClick={close}>
        <Icon name="close" size={19} />
      </button>
      {children}
    </dialog>
  );
}
