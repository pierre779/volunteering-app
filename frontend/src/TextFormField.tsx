import type { UseFormRegister } from "react-hook-form";


interface TextFormFieldProps {
  
  label: string; // Label that precedes the input form.
  placeholder: string; // Placeholder text inside of the form.
  
  sensitive: boolean; // If true, masks all data inputted.
}



TextFormField.defaultProps = {
  label: "Label",
  placeholder: "",
  sensitive: false,
}
//TODO: Add a toggleVisibility function that allows switching between 'password' & 'text' types dynamically.
export default function TextFormField({label, placeholder, sensitive, ...register}: TextFormFieldProps) {
  
  return (
    // We're returning a div here so that each FormField displays on its own line
    <div className="test">
      <label htmlFor={label}>{label + ": "} </label>
      <input 
        {...register}
        type={sensitive ? 'password' : 'text'}
        id={label}
        placeholder={placeholder}
      ></input>
    </div>
  );
}
