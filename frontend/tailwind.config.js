/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // 60% Primary — Warm, calm surfaces & grounded civic shell
        primary: {
          canvas: '#F6F4EF',     // Warm alabaster page background
          surface: '#FCFBF8',    // Elevated card / form surface
          subtle: '#EDEAE2',     // Secondary inset / table header
          border: '#DDD7CC',     // Warm stone hairline border
          shell: '#182C28',      // Grounded deep pine-slate header/sidebar
          shellHover: '#233D38', // Shell hover state
        },
        // 30% Secondary — High-contrast, low-strain typographic ink
        secondary: {
          heading: '#192220',    // Deep charcoal-ink headings (WCAG AAA)
          body: '#414E4A',       // Muted slate-umber body copy (WCAG AA+)
          muted: '#687571',      // Captions, timestamps, metadata
          onShell: '#E9ECEA',    // Text on dark shell
          onShellMuted: '#A7B5B0',
        },
        // 10% Tertiary — Intentional, human-warm action buttons
        tertiary: {
          base: '#B44C27',       // Warm terracotta primary CTA button
          hover: '#963D1E',      // Button hover
          active: '#7E3218',     // Button active
          tint: '#F9EDE8',       // Soft tint for focus/active accents
          accent: '#1F5C4E',     // Secondary calm pine action / active nav
          accentHover: '#16443A',
        },
      },
      fontFamily: {
        heading: ['"Source Serif 4"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
};
