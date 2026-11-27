import { CharacterId } from '../types/game';

interface CharacterPortraitProps {
  characterId: CharacterId;
  className?: string;
}

export function CharacterPortrait({
  characterId,
  className = 'h-11 w-11',
}: CharacterPortraitProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      {characterId === 'lira' && (
        <>
          <path
            d="M14 28 C12 42, 16 54, 22 56 L42 56 C48 54, 52 42, 50 28 C50 15, 42 10, 32 10 C22 10, 14 15, 14 28 Z"
            fill="#5c3317"
          />
          <path d="M18 58 C20 47, 44 47, 46 58 Z" fill="#f43f8e" />
          <circle cx="32" cy="33" r="14" fill="#ffe1cb" />
          <ellipse cx="23" cy="36" rx="2.6" ry="1.6" fill="#fb7185" opacity="0.55" />
          <ellipse cx="41" cy="36" rx="2.6" ry="1.6" fill="#fb7185" opacity="0.55" />
          <ellipse cx="26.5" cy="32" rx="2.5" ry="3.2" fill="#2c1608" />
          <ellipse cx="37.5" cy="32" rx="2.5" ry="3.2" fill="#2c1608" />
          <circle cx="25.6" cy="30.8" r="1.0" fill="#ffffff" />
          <circle cx="36.6" cy="30.8" r="1.0" fill="#ffffff" />
          <path
            d="M28.5 39 Q32 42.5 35.5 39"
            fill="none"
            stroke="#e11d48"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <path
            d="M17 29 C19 19, 27 16, 32 21 C37 16, 45 19, 47 29 C44 23, 38 22, 32 24 C26 22, 20 23, 17 29 Z"
            fill="#6b3a1a"
          />
          <ellipse
            cx="24"
            cy="13"
            rx="6.5"
            ry="4.5"
            transform="rotate(-18 24 13)"
            fill="#f43f8e"
            stroke="#ffffff"
            strokeWidth="1.2"
          />
          <ellipse
            cx="40"
            cy="13"
            rx="6.5"
            ry="4.5"
            transform="rotate(18 40 13)"
            fill="#f43f8e"
            stroke="#ffffff"
            strokeWidth="1.2"
          />
          <circle cx="32" cy="14" r="3.4" fill="#fb7185" stroke="#ffffff" strokeWidth="1.2" />
        </>
      )}

      {characterId === 'leo' && (
        <>
          <path d="M18 58 C20 47, 44 47, 46 58 Z" fill="#0ea5e9" />
          <path d="M29 48 L35 48 L34 58 L30 58 Z" fill="#fde047" />
          <circle cx="32" cy="34" r="14" fill="#f7d0b2" />
          <ellipse cx="23" cy="37" rx="2.3" ry="1.4" fill="#fb7185" opacity="0.45" />
          <ellipse cx="41" cy="37" rx="2.3" ry="1.4" fill="#fb7185" opacity="0.45" />
          <ellipse cx="26.5" cy="33" rx="2.5" ry="3.1" fill="#1e3a8a" />
          <ellipse cx="37.5" cy="33" rx="2.5" ry="3.1" fill="#1e3a8a" />
          <circle cx="25.6" cy="31.8" r="1.0" fill="#ffffff" />
          <circle cx="36.6" cy="31.8" r="1.0" fill="#ffffff" />
          <path
            d="M28.5 40 Q32 43.2 35.5 40"
            fill="none"
            stroke="#c2410c"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <path
            d="M17 29 L22 22 L27 27 L32 21 L37 27 L42 22 L47 29 Z"
            fill="#5b3117"
          />
          {/* Explorer Cap */}
          <path d="M16 24 C17 11, 47 11, 48 24 Z" fill="#0284c7" stroke="#ffffff" strokeWidth="1.2" />
          <path d="M15 24 Q32 29 51 24 Q42 21 32 21 Q22 21 15 24 Z" fill="#ffffff" />
          <polygon
            points="32,12 33.4,15 36.6,15.4 34.2,17.4 34.8,20.5 32,18.9 29.2,20.5 29.8,17.4 27.4,15.4 30.6,15"
            fill="#fde047"
          />
        </>
      )}

      {characterId === 'luna' && (
        <>
          <circle cx="18" cy="17" r="6.5" fill="#5b21b6" />
          <circle cx="46" cy="17" r="6.5" fill="#5b21b6" />
          <path d="M18 58 C20 47, 44 47, 46 58 Z" fill="#4338ca" />
          <circle cx="32" cy="34" r="14" fill="#fce3d8" />
          <ellipse cx="23" cy="37" rx="2.5" ry="1.5" fill="#f472b6" opacity="0.5" />
          <ellipse cx="41" cy="37" rx="2.5" ry="1.5" fill="#f472b6" opacity="0.5" />
          <ellipse cx="26.5" cy="33" rx="2.5" ry="3.2" fill="#4c1d95" />
          <ellipse cx="37.5" cy="33" rx="2.5" ry="3.2" fill="#4c1d95" />
          <circle cx="25.6" cy="31.8" r="1.0" fill="#ffffff" />
          <circle cx="36.6" cy="31.8" r="1.0" fill="#ffffff" />
          <path
            d="M28.5 40 Q32 43 35.5 40"
            fill="none"
            stroke="#be185d"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M17 29 C19 19, 27 16, 32 21 C37 16, 45 19, 47 29 C44 23, 38 22, 32 24 C26 22, 20 23, 17 29 Z"
            fill="#5b21b6"
          />
          <polygon points="32,7 33.4,10.5 37,11 34.4,13.5 35,17 32,15.2 29,17 29.6,13.5 27,11 30.6,10.5" fill="#fde047" />
        </>
      )}

      {characterId === 'mimi' && (
        <>
          <path d="M17 26 L18 11 L28 21 Z" fill="#f472b6" stroke="#be185d" strokeWidth="1.2" />
          <path d="M47 26 L46 11 L36 21 Z" fill="#f472b6" stroke="#be185d" strokeWidth="1.2" />
          <path d="M19 24 L20 15 L25 21 Z" fill="#fbcfe8" />
          <path d="M45 24 L44 15 L39 21 Z" fill="#fbcfe8" />
          <path
            d="M15 31 C14 43, 18 52, 24 53 L40 53 C46 52, 50 43, 49 31 C49 18, 42 14, 32 14 C22 14, 15 18, 15 31 Z"
            fill="#f472b6"
          />
          <path d="M18 58 C20 48, 44 48, 46 58 Z" fill="#f9a8d4" />
          <circle cx="32" cy="51" r="2.8" fill="#fde047" />
          <circle cx="32" cy="34" r="14" fill="#ffe5d6" />
          <ellipse cx="23" cy="37" rx="2.6" ry="1.6" fill="#fb7185" opacity="0.55" />
          <ellipse cx="41" cy="37" rx="2.6" ry="1.6" fill="#fb7185" opacity="0.55" />
          <ellipse cx="26.5" cy="33" rx="2.5" ry="3.2" fill="#065f46" />
          <ellipse cx="37.5" cy="33" rx="2.5" ry="3.2" fill="#065f46" />
          <circle cx="25.6" cy="31.8" r="1.0" fill="#ffffff" />
          <circle cx="36.6" cy="31.8" r="1.0" fill="#ffffff" />
          <path
            d="M28.5 39.5 Q30.5 42 32 39.5 Q33.5 42 35.5 39.5"
            fill="none"
            stroke="#e11d48"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
          <path
            d="M17 29 C19 19, 27 16, 32 21 C37 16, 45 19, 47 29 C44 23, 38 22, 32 24 C26 22, 20 23, 17 29 Z"
            fill="#f472b6"
          />
        </>
      )}

      {characterId === 'theo' && (
        <>
          <path d="M18 58 C20 47, 44 47, 46 58 Z" fill="#2563eb" />
          <circle cx="32" cy="34" r="14" fill="#fae0c8" />
          <ellipse cx="23" cy="37" rx="2.2" ry="1.4" fill="#fb7185" opacity="0.4" />
          <ellipse cx="41" cy="37" rx="2.2" ry="1.4" fill="#fb7185" opacity="0.4" />
          <ellipse cx="26.5" cy="33" rx="2.5" ry="3.1" fill="#0369a1" />
          <ellipse cx="37.5" cy="33" rx="2.5" ry="3.1" fill="#0369a1" />
          <circle cx="25.6" cy="31.8" r="1.0" fill="#ffffff" />
          <circle cx="36.6" cy="31.8" r="1.0" fill="#ffffff" />
          <path
            d="M28.5 40 Q32 43 35.5 40"
            fill="none"
            stroke="#b45309"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M17 30 C19 18, 28 16, 33 21 C38 17, 45 20, 47 30 C44 24, 38 23, 32 24 C26 23, 20 24, 17 30 Z"
            fill="#d97706"
          />
          <path d="M22 18 L24 10 L32 14 L40 10 L42 18 Z" fill="#fde047" stroke="#b45309" strokeWidth="1.2" />
          <circle cx="32" cy="14" r="1.8" fill="#e11d48" />
        </>
      )}

      {characterId === 'flora' && (
        <>
          <circle cx="32" cy="13" r="7" fill="#b45309" />
          <path d="M18 58 C20 47, 44 47, 46 58 Z" fill="#10b981" />
          <circle cx="32" cy="34" r="14" fill="#eab68e" />
          <ellipse cx="23" cy="37" rx="2.5" ry="1.5" fill="#fb7185" opacity="0.5" />
          <ellipse cx="41" cy="37" rx="2.5" ry="1.5" fill="#fb7185" opacity="0.5" />
          <ellipse cx="26.5" cy="33" rx="2.5" ry="3.2" fill="#14532d" />
          <ellipse cx="37.5" cy="33" rx="2.5" ry="3.2" fill="#14532d" />
          <circle cx="25.6" cy="31.8" r="1.0" fill="#ffffff" />
          <circle cx="36.6" cy="31.8" r="1.0" fill="#ffffff" />
          <path
            d="M28.5 40 Q32 43.2 35.5 40"
            fill="none"
            stroke="#be185d"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M17 29 C19 19, 27 16, 32 21 C37 16, 45 19, 47 29 C44 23, 38 22, 32 24 C26 22, 20 23, 17 29 Z"
            fill="#b45309"
          />
          <circle cx="22" cy="18" r="3" fill="#f472b6" />
          <circle cx="32" cy="16" r="3.2" fill="#fde047" />
          <circle cx="42" cy="18" r="3" fill="#34d399" />
        </>
      )}
    </svg>
  );
}
