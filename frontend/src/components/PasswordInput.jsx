import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

/**
 * Reusable password input with RTL/LTR-aware Show/Hide toggle button.
 */
const PasswordInput = ({
  value,
  onChange,
  required = false,
  minLength,
  placeholder = '',
  className = '',
  autoComplete = 'current-password',
}) => {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="relative">
      <input
        type={showPassword ? 'text' : 'password'}
        required={required}
        minLength={minLength}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className={`w-full ps-3.5 pe-11 py-2.5 rounded-xl border border-ivory-border dark:border-slate-700 bg-ivory-warm dark:bg-slate-darker focus:outline-none focus:ring-2 focus:ring-emerald-deep ${className}`}
      />
      <button
        type="button"
        onClick={() => setShowPassword((prev) => !prev)}
        aria-label={showPassword ? 'Hide password' : 'Show password'}
        title={showPassword ? 'Hide password' : 'Show password'}
        className="absolute inset-y-0 end-3 flex items-center justify-center text-slate-500 hover:text-emerald-deep dark:text-slate-400 dark:hover:text-gold-light transition focus:outline-none"
      >
        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </div>
  );
};

export default PasswordInput;
