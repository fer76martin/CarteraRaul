import React, { useState, useEffect, useRef } from 'react';
import { Camera, RefreshCw } from 'lucide-react';

interface LogoMMCProps {
  className?: string;
  allowCustomUpload?: boolean;
}

const LOGO_STORAGE_KEY = 'mmc_custom_brand_logo_base64';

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
      {/* Hidden file input for uploading the exact PNG */}
      {allowCustomUpload && (
        <input
          type="file"
          ref={fileInputRef}
          accept="image/png,image/jpeg,image/webp,image/svg+xml"
          className="hidden"
          onChange={handleFileUpload}
        />
      )}

      {/* If the user loaded their exact PNG logo */}
      {customLogoUrl ? (
        <div className="flex items-center gap-1.5">
          <img
            src={customLogoUrl}
            alt="Logo Martin Madera Consultores"
            className={`object-contain max-h-12 sm:max-h-14 w-auto ${className}`}
          />
          {allowCustomUpload && (
            <button
              type="button"
              onClick={handleResetToDefault}
              className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-slate-700 bg-white shadow-xs rounded-full border border-slate-200 transition-opacity text-[10px]"
              title="Restablecer logotipo vectorial"
            >
              <RefreshCw className="w-3 h-3" />
            </button>
          )}
        </div>
      ) : (
        /* High-fidelity Vector SVG reproducing the continuous one-line family and signature */
        <div
          onClick={() => allowCustomUpload && fileInputRef.current?.click()}
          className={`flex items-center select-none cursor-pointer ${className}`}
          title={allowCustomUpload ? 'Haz clic para seleccionar el archivo Logo MMC 2026.png original de tu equipo' : ''}
        >
          <svg
            viewBox="0 0 540 120"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="h-full w-auto max-w-full"
          >
            {/* CONTINUOUS ONE-LINE ART FAMILY (Father, Child, Mother) */}
            <g
              stroke="#222831"
              strokeWidth="2.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            >
              {/* Baseline entry wave */}
              <path d="M 8 102 C 22 102 32 98 44 92" />

              {/* FATHER FIGURE */}
              {/* Left leg going up to waist */}
              <path d="M 44 92 C 43 75 42 60 46 44" />
              {/* Father Torso / Shoulder / Neck */}
              <path d="M 46 44 C 47 36 50 28 54 22" />
              {/* Father Head / Hair outline */}
              <path d="M 54 22 C 57 15 65 14 71 18 C 76 22 75 32 70 37 C 65 41 62 43 62 48" />
              {/* Father Chest and right arm reaching down to hold child */}
              <path d="M 62 48 C 65 55 72 65 82 78" />
              {/* Father Back, Hip and right leg extending to ground */}
              <path d="M 70 37 C 75 48 77 62 76 78 C 75 88 77 98 78 104" />
              <path d="M 44 92 L 44 104" />

              {/* CENTER CHILD FIGURE */}
              {/* Hand connecting dad to child */}
              <path d="M 82 78 C 86 75 90 71 94 65" />
              {/* Child Head */}
              <path d="M 94 65 C 93 58 96 52 101 49 C 107 46 112 49 114 55 C 115 61 112 66 107 68" />
              {/* Child Body & Little Legs */}
              <path d="M 107 68 C 108 78 108 88 104 104" />
              <path d="M 108 78 C 110 88 111 96 113 104" />
              {/* Child right arm holding mother */}
              <path d="M 112 68 C 118 72 122 76 128 80" />

              {/* MOTHER FIGURE */}
              {/* Mother left arm holding child */}
              <path d="M 128 80 C 134 72 138 60 142 48" />
              {/* Mother Head with flowing feminine hair */}
              <path d="M 142 48 C 138 40 137 28 143 20 C 149 13 158 13 164 18 C 170 23 169 34 166 42" />
              {/* Flowing hair curve */}
              <path d="M 143 20 C 137 26 135 38 137 50 C 139 60 142 66 145 70" />
              {/* Mother Dress / A-line silhouette */}
              <path d="M 166 42 C 163 50 156 54 150 56" />
              <path d="M 150 56 C 158 64 163 76 168 88 C 171 94 175 99 180 100" />
              <path d="M 180 100 C 166 102 150 102 142 100 C 144 88 145 78 147 64" />
              {/* Mother Legs under dress */}
              <path d="M 152 101 L 151 108" />
              <path d="M 164 101 L 165 108" />

              {/* Line continuing from mother's dress to the right */}
              <path d="M 180 100 C 190 104 205 104 220 104" />
            </g>

            {/* BRAND TYPOGRAPHY: MARTIN MADERA (Brush signature script) */}
            <g fill="#1f2937">
              <text
                x="202"
                y="69"
                fontFamily="'Alex Brush', 'Caveat', 'Dancing Script', 'Brush Script MT', cursive"
                fontSize="68"
                fontWeight="700"
                letterSpacing="-0.5px"
              >
                Martin Madera
              </text>

              {/* Registered Trademark ® */}
              <circle cx="508" cy="38" r="6.8" stroke="#1f2937" strokeWidth="1.2" fill="none" />
              <text
                x="508"
                y="41.5"
                fontFamily="Arial, sans-serif"
                fontSize="8.5"
                fontWeight="bold"
                textAnchor="middle"
                fill="#1f2937"
              >
                R
              </text>

              {/* CONSULTORES with flanking horizontal lines */}
              <line
                x1="202"
                y1="96"
                x2="252"
                y2="96"
                stroke="#1f2937"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <text
                x="354"
                y="102"
                fontFamily="'Montserrat', 'Century Gothic', Arial, sans-serif"
                fontSize="17.5"
                fontWeight="700"
                letterSpacing="7px"
                textAnchor="middle"
                fill="#1f2937"
              >
                CONSULTORES
              </text>
              <line
                x1="454"
                y1="96"
                x2="508"
                y2="96"
                stroke="#1f2937"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </g>
          </svg>

          {allowCustomUpload && (
            <span
              className="opacity-0 group-hover:opacity-100 ml-1.5 p-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 text-[10px] transition-opacity"
              title="Cambiar o subir archivo PNG del logo"
            >
              <Camera className="w-3 h-3" />
            </span>
          )}
        </div>
      )}
    </div>
  );
};
