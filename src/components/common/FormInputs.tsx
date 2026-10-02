import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  icon?: React.ReactNode;
}

export const Input: React.FC<InputProps> = ({
  label,
  helperText,
  error,
  icon,
  className = '',
  id,
  ...props
}) => {
  const inputId = id || (label ? label.replace(/\s+/g, '-').toLowerCase() : undefined);

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-semibold text-[#1E293B]">
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {icon && (
          <span className="absolute inset-y-0 start-0 flex items-center ps-3 text-[#64748B] pointer-events-none">
            {icon}
          </span>
        )}
        <input
          id={inputId}
          className={`w-full bg-[#F5F5F5] hover:bg-[#F0F0F0] focus:bg-white text-[#1E293B] text-sm rounded-[12px] border transition-all duration-150 py-2.5 px-3.5 focus:outline-none focus:ring-2 focus:ring-[#582F8E]/30 focus:border-[#582F8E] placeholder:text-[#94A3B8] disabled:opacity-60 disabled:cursor-not-allowed ${
            icon ? 'ps-10' : ''
          } ${error ? 'border-rose-400 focus:ring-rose-200' : 'border-[#E2E8F0]'} ${className}`}
          {...props}
        />
      </div>
      {error && <p className="text-xs text-rose-600 mt-1">{error}</p>}
      {helperText && !error && <p className="text-xs text-[#64748B] mt-1">{helperText}</p>}
    </div>
  );
};

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: { value: string | number; label: string }[];
}

export const Select: React.FC<SelectProps> = ({
  label,
  error,
  options,
  className = '',
  id,
  ...props
}) => {
  const selectId = id || (label ? label.replace(/\s+/g, '-').toLowerCase() : undefined);

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label htmlFor={selectId} className="block text-xs font-semibold text-[#1E293B]">
          {label}
        </label>
      )}
      <select
        id={selectId}
        className={`w-full bg-[#F5F5F5] hover:bg-[#F0F0F0] focus:bg-white text-[#1E293B] text-sm rounded-[12px] border transition-all duration-150 py-2.5 px-3.5 focus:outline-none focus:ring-2 focus:ring-[#582F8E]/30 focus:border-[#582F8E] disabled:opacity-60 cursor-pointer ${
          error ? 'border-rose-400 focus:ring-rose-200' : 'border-[#E2E8F0]'
        } ${className}`}
        {...props}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error && <p className="text-xs text-rose-600 mt-1">{error}</p>}
    </div>
  );
};

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const Textarea: React.FC<TextareaProps> = ({
  label,
  error,
  helperText,
  className = '',
  id,
  ...props
}) => {
  const areaId = id || (label ? label.replace(/\s+/g, '-').toLowerCase() : undefined);

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label htmlFor={areaId} className="block text-xs font-semibold text-[#1E293B]">
          {label}
        </label>
      )}
      <textarea
        id={areaId}
        rows={3}
        className={`w-full bg-[#F5F5F5] hover:bg-[#F0F0F0] focus:bg-white text-[#1E293B] text-sm rounded-[12px] border transition-all duration-150 p-3 focus:outline-none focus:ring-2 focus:ring-[#582F8E]/30 focus:border-[#582F8E] placeholder:text-[#94A3B8] disabled:opacity-60 ${
          error ? 'border-rose-400 focus:ring-rose-200' : 'border-[#E2E8F0]'
        } ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-rose-600 mt-1">{error}</p>}
      {helperText && !error && <p className="text-xs text-[#64748B] mt-1">{helperText}</p>}
    </div>
  );
};
