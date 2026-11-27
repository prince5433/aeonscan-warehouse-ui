import { Warehouse, X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className="brand">
      <span className="brand-mark">
        <Warehouse size={23} strokeWidth={1.7} />
      </span>
      <span>
        Aeon<span className="brand-light">Scan</span>
        {!compact && <small>WAREHOUSE INTELLIGENCE</small>}
      </span>
    </div>
  );
}

export function ErrorMessage({ error }: { error: unknown }) {
  return error ? (
    <div role="alert" className="error-message">
      {error instanceof Error
        ? error.message
        : "Something went wrong. Please retry."}
    </div>
  ) : null;
}

export function Dialog({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div className="dialog-header">
        <h2>{title}</h2>
        <button
          className="icon-button"
          aria-label="Close dialog"
          onClick={onClose}
        >
          <X size={20} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
