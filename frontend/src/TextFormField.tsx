import type { UseFormRegisterReturn } from "react-hook-form";

// UseFormRegisterReturn is what register("fieldName") returns: name, onChange, onBlur and ref.
// We add our own label, placeholder and sensitive props on top.
type TextFormFieldProps = UseFormRegisterReturn & {
  label: string;        // Label shown above the input.
  placeholder?: string; // Hint text inside the input.
  sensitive?: boolean;  // If true, masks what's typed (for passwords).
  autoComplete?: string; // Lets the browser offer saved emails/passwords.
  invalid?: boolean;    // If true, the field is drawn with an error outline.
};

// The defaults are written in the parameter list. React 19 ignores TextFormField.defaultProps,
// which is why the Confirm Password field used to show the password in plain text.
//TODO: Add a toggleVisibility function that allows switching between 'password' & 'text' types dynamically.
export default function TextFormField({
  label,
  placeholder = "",
  sensitive = false,
  autoComplete,
  invalid = false,
  ...register
}: TextFormFieldProps) {
  // The field name is unique in a form, so it makes a safer id than the label text.
  const inputId = register.name;

  return (
    // A div so each field sits on its own line
    <div className="form-field">
      <label className="form-field__label" htmlFor={inputId}>{label}</label>
      <input
        {...register}
        className="form-field__input"
        id={inputId}
        type={sensitive ? "password" : "text"}
        placeholder={placeholder}
        autoComplete={autoComplete}
        aria-invalid={invalid}
      />
    </div>
  );
}
