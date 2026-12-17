import React, { useState, useEffect, useRef } from 'react';
import { RefreshCw } from 'lucide-react';

interface LogoMMCProps {
  className?: string;
  allowCustomUpload?: boolean;
}

const LOGO_STORAGE_KEY = 'raul_custom_brand_logo_base64';
const DEFAULT_LOGO_URL = `${import.meta.env.BASE_URL}Logo_Estrategia_Instagram_WhatsApp_1080x1080.jpg`;

export const LogoMMC: React.FC<LogoMMCProps> = ({
  className = 'h-11 sm:h-12 w-auto',
  allowCustomUpload = true,
}) => {
  const [customLogoUrl, setCustomLogoUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(LOGO_STORAGE_KEY);
      if (saved && saved.startsWith('data:image/')) {
        setCustomLogoUrl(saved);
      }
    } catch (e) {
      console.error('Error al cargar logo personalizado:', e);
    }
  }, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        if (result) {
          setCustomLogoUrl(result);
          try {
            localStorage.setItem(LOGO_STORAGE_KEY, result);
          } catch (err) {
            console.error('Error guardando logo en localStorage:', err);
          }
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleResetToDefault = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCustomLogoUrl(null);
    try {
      localStorage.removeItem(LOGO_STORAGE_KEY);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="relative group inline-flex items-center">
      {allowCustomUpload && (
        <input
          type="file"
          ref={fileInputRef}
          accept="image/png,image/jpeg,image/webp,image/svg+xml"
          className="hidden"
          onChange={handleFileUpload}
        />
      )}

      <div className="flex items-center gap-1.5">
        <img
          src={customLogoUrl || DEFAULT_LOGO_URL}
          alt="Logo Estrategia Patrimonial"
          onClick={() => allowCustomUpload && fileInputRef.current?.click()}
          className={`object-contain max-h-12 sm:max-h-14 w-auto rounded-md ${
            allowCustomUpload ? 'cursor-pointer' : ''
          } ${className}`}
          title={allowCustomUpload ? 'Haz clic para cambiar el logotipo' : ''}
        />
        {customLogoUrl && allowCustomUpload && (
          <button
            type="button"
            onClick={handleResetToDefault}
            className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-slate-700 bg-white shadow-xs rounded-full border border-slate-200 transition-opacity text-[10px]"
            title="Restablecer logotipo por defecto"
          >
            <RefreshCw className="w-3 h-3" />
          </button>
        )}
      </div>
    </div>
  );
};
