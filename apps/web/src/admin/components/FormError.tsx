import { describeError } from "../errors";

/** Muestra el error de guardar o subir en un formulario del panel (nada si no hay error). */
export const FormError = ({ error }: { error: unknown }) => {
  if (!error) return null;
  const { message, details } = describeError(error);

  return (
    <div role="alert" style={{ marginTop: "16px", padding: "10px 12px", border: "1px solid #c0392b", borderRadius: "6px", color: "#c0392b", background: "#fdecea" }}>
      <strong>{message}</strong>
      {details.length > 0 && (
        <ul style={{ margin: "6px 0 0", paddingLeft: "18px" }}>
          {details.map((detail) => (
            <li key={detail}>{detail}</li>
          ))}
        </ul>
      )}
    </div>
  );
};
