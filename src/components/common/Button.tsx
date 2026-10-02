import React from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'soft';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: React.ReactNode;
  iconPosition?: 'start' | 'end';
  isLoading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  icon,
  iconPosition = 'start',
  isLoading = false,
  className = '',
  disabled,
  ...props
}) => {
  const baseStyles =
    'inline-flex items-center justify-center font-medium transition-all duration-150 rounded-[12px] focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed select-none cursor-pointer';

  const sizeStyles = {
    sm: 'text-xs px-3 py-1.5 gap-1.5 h-8',
    md: 'text-sm px-4 py-2 gap-2 h-10',
    lg: 'text-base px-5 py-2.5 gap-2.5 h-12',
  };

  const variantStyles = {
    primary:
      'bg-[#582F8E] hover:bg-[#482476] text-white shadow-sm focus:ring-[#582F8E]/40 border border-transparent',
    secondary:
      'bg-[#7C43C7] hover:bg-[#6834ab] text-white shadow-sm focus:ring-[#7C43C7]/40 border border-transparent',
    soft:
      'bg-[#F3EAFA] hover:bg-[#ebdcf8] text-[#582F8E] focus:ring-[#582F8E]/30 border border-transparent font-semibold',
    outline:
      'bg-white hover:bg-[#F8FAFC] text-[#1E293B] border border-[#E2E8F0] hover:border-[#CBD5E1] focus:ring-[#582F8E]/20',
    ghost:
      'bg-transparent hover:bg-[#F5F5F5] text-[#1E293B] focus:ring-[#582F8E]/20 border border-transparent',
    danger:
      'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 focus:ring-rose-400',
  };

  return (
    <button
      className={`${baseStyles} ${sizeStyles[size]} ${variantStyles[variant]} ${className}`}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
      ) : (
        <>
          {icon && iconPosition === 'start' && <span className="shrink-0">{icon}</span>}
          {children}
          {icon && iconPosition === 'end' && <span className="shrink-0">{icon}</span>}
        </>
      )}
    </button>
  );
};
