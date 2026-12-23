import Select from "react-select";
import AsyncSelect from "react-select/async";

const buildSelectStyles = (hasError) => ({
  control: (base, state) => ({
    ...base,
    minHeight: "40px",
    borderRadius: "0.5rem",
    borderColor: hasError
      ? "#ef4444"
      : state.isFocused
      ? "#0d9488"
      : "#cbd5e1",
    boxShadow: state.isFocused
      ? hasError
        ? "0 0 0 2px rgba(239, 68, 68, 0.15)"
        : "0 0 0 2px rgba(13, 148, 136, 0.15)"
      : "none",
    "&:hover": {
      borderColor: state.isFocused ? "#0d9488" : "#94a3b8",
    },
    fontSize: "0.875rem",
    backgroundColor: state.isDisabled ? "#f1f5f9" : "#ffffff",
  }),
  menu: (base) => ({
    ...base,
    borderRadius: "0.75rem",
    overflow: "hidden",
    boxShadow: "0 10px 25px -5px rgba(15, 23, 42, 0.12)",
    border: "1px solid #e2e8f0",
    zIndex: 50,
  }),
  menuPortal: (base) => ({ ...base, zIndex: 9999 }),
  option: (base, state) => ({
    ...base,
    fontSize: "0.875rem",
    backgroundColor: state.isSelected
      ? "#0f766e"
      : state.isFocused
      ? "#f0fdfa"
      : "#ffffff",
    color: state.isSelected ? "#ffffff" : "#1e293b",
    cursor: "pointer",
  }),
  placeholder: (base) => ({
    ...base,
    color: "#94a3b8",
  }),
});

export const AppSelect = ({
  async = false,
  options = [],
  loadOptions,
  value,
  onChange,
  placeholder = "Pilih...",
  isClearable = false,
  isSearchable = true,
  isDisabled = false,
  error = false,
  defaultOptions = true,
  noOptionsMessage = () => "Data tidak ditemukan",
  loadingMessage = () => "Mencari...",
  menuPlacement = "auto",
  maxMenuHeight = 220,
  className = "",
}) => {
  const styles = buildSelectStyles(error);
  const commonProps = {
    value,
    onChange,
    placeholder,
    isClearable,
    isSearchable,
    isDisabled,
    styles,
    noOptionsMessage,
    menuPlacement,
    maxMenuHeight,
    menuPortalTarget: typeof document !== "undefined" ? document.body : null,
    className,
  };

  if (async && loadOptions) {
    return (
      <AsyncSelect
        {...commonProps}
        cacheOptions
        defaultOptions={defaultOptions}
        loadOptions={loadOptions}
        loadingMessage={loadingMessage}
      />
    );
  }

  return <Select {...commonProps} options={options} />;
};
