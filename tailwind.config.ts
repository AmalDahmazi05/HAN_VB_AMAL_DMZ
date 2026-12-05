import type { Config } from 'tailwindcss';
import animate from 'tailwindcss-animate';

/**
 * Design system HANVB – signature « Croissant & Ligne de court ».
 * Les couleurs sémantiques (background, primary…) pointent vers des variables CSS
 * définies dans src/index.css (mode clair / sombre). La palette brute du club est
 * exposée sous `hn-*`.
 */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    container: { center: true, padding: { DEFAULT: '1.25rem', md: '2rem' }, screens: { '2xl': '1320px' } },
    extend: {
      colors: {
        hn: {
          deep: '#14573A', // vert foncé du club
          vivid: '#1FA35C', // vert vif
          mint: '#E7F6EC', // vert très clair (dégradés)
          ink: '#0A0F0C', // noir maillot
          night: '#06120C', // fond mode sombre
          forest: '#0B2A1D', // surfaces mode sombre
        },
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: { DEFAULT: 'hsl(var(--primary))', foreground: 'hsl(var(--primary-foreground))' },
        secondary: { DEFAULT: 'hsl(var(--secondary))', foreground: 'hsl(var(--secondary-foreground))' },
        destructive: { DEFAULT: 'hsl(var(--destructive))', foreground: 'hsl(var(--destructive-foreground))' },
        muted: { DEFAULT: 'hsl(var(--muted))', foreground: 'hsl(var(--muted-foreground))' },
        accent: { DEFAULT: 'hsl(var(--accent))', foreground: 'hsl(var(--accent-foreground))' },
        popover: { DEFAULT: 'hsl(var(--popover))', foreground: 'hsl(var(--popover-foreground))' },
        card: { DEFAULT: 'hsl(var(--card))', foreground: 'hsl(var(--card-foreground))' },
      },
      fontFamily: {
        display: ['"Big Shoulders Display"', '"Cairo Variable"', 'Impact', 'sans-serif'],
        sans: ['"Inter Variable"', '"Cairo Variable"', 'system-ui', 'sans-serif'],
        arabic: ['"Cairo Variable"', 'Tahoma', 'sans-serif'],
      },
      borderRadius: { lg: 'var(--radius)', md: 'calc(var(--radius) - 4px)', sm: 'calc(var(--radius) - 8px)', '4xl': '2rem', '5xl': '2.75rem' },
      fontSize: { mega: ['clamp(3.5rem, 13vw, 11rem)', { lineHeight: '0.85', letterSpacing: '-0.01em' }] },
      boxShadow: {
        glow: '0 0 0 1px rgb(31 163 92 / .25), 0 10px 40px -10px rgb(31 163 92 / .55)',
        'glow-lg': '0 30px 80px -20px rgb(31 163 92 / .6)',
        float: '0 40px 60px -30px rgb(0 0 0 / .55)',
      },
      keyframes: {
        marquee: { from: { transform: 'translateX(0)' }, to: { transform: 'translateX(-50%)' } },
        'marquee-rtl': { from: { transform: 'translateX(0)' }, to: { transform: 'translateX(50%)' } },
        levitate: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-18px)' } },
        'shadow-breathe': { '0%,100%': { transform: 'scaleX(1)', opacity: '.55' }, '50%': { transform: 'scaleX(.78)', opacity: '.3' } },
        'halo-pulse': { '0%,100%': { opacity: '.55', transform: 'scale(1)' }, '50%': { opacity: '.95', transform: 'scale(1.08)' } },
        'accordion-down': { from: { height: '0' }, to: { height: 'var(--radix-accordion-content-height)' } },
        'accordion-up': { from: { height: 'var(--radix-accordion-content-height)' }, to: { height: '0' } },
      },
      animation: {
        marquee: 'marquee 40s linear infinite',
        'marquee-rtl': 'marquee-rtl 40s linear infinite',
        levitate: 'levitate 6s ease-in-out infinite',
        'shadow-breathe': 'shadow-breathe 6s ease-in-out infinite',
        'halo-pulse': 'halo-pulse 4s ease-in-out infinite',
      },
    },
  },
  plugins: [animate],
} satisfies Config;
