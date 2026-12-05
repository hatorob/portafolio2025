import { describeError } from "../errors";
import "./admin.scss";

/** Muestra el error de guardar o subir en un formulario del panel (nada si no hay error). */
export const FormError = ({ error }: { error: unknown }) => {
  if (!error) return null;
  const { message, details } = describeError(error);

  return (
    <div role="alert" className="admin-error">
      <strong>{message}</strong>
      {details.length > 0 && (
        <ul>
          {details.map((detail) => (
            <li key={detail}>{detail}</li>
          ))}
        </ul>
      )}
    </div>
  );
};
