export const brands = [
    { name: 'oxxio', src: '/assets/Brand Logos SVG/oxxio-logo.svg' },
    { name: 'hema', src: '/assets/Brand Logos SVG/hema-logo.svg' },
    { name: 'kfc', src: '/assets/Brand Logos SVG/kfc-logo.svg' },
    { name: 'swapfiets', src: '/assets/Brand Logos SVG/swapfiets-logo.svg' },
    { name: 'anwb', src: '/assets/Brand Logos SVG/anwb-logo.svg' },
    { name: 'netflix', src: '/assets/Brand Logos SVG/netflix-logo.svg' },
    { name: 'ace-tate', src: '/assets/Brand Logos SVG/ace-tate-logo.svg' },
    { name: 'getir', src: '/assets/Brand Logos SVG/getir-logo.svg' },
];

export const colors = [
    'var(--color-green)', 'var(--color-lightblue)', 'var(--color-darkblue)',
    'var(--color-lightgreen)', 'var(--color-orange)', 'var(--color-maroon)', 'var(--color-pink)',
];

const icon = (path: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 24 24" fill="none" data-wiggle-target="" aria-hidden="true"><path fill="currentColor" d="${path}"/></svg>`;

export const SOCIAL_ICONS = {
    LinkedIn: '<svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 40 40" fill="none" data-wiggle-target="" aria-hidden="true"><path fill="currentColor" d="M9 14h5v17H9zM11.5 6a3 3 0 1 1 0 6 3 3 0 0 1 0-6ZM17 14h5v2.3c1-1.6 2.8-2.8 5.5-2.8 5 0 6.5 3.3 6.5 7.7V31h-5v-8.7c0-2.1 0-4.8-3-4.8s-3.5 2.3-3.5 4.7V31h-5V14Z"/></svg>',
    Instagram: icon('M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5Zm0 2a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3H7Zm5 3.5A4.5 4.5 0 1 1 12 16.5 4.5 4.5 0 0 1 12 7.5Zm0 2A2.5 2.5 0 1 0 12 14.5 2.5 2.5 0 0 0 12 9.5Zm5.25-3a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5Z'),
    GitHub: icon('M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.18-3.37-1.18-.46-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.9 1.53 2.34 1.09 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.64 0 0 .84-.27 2.75 1.02A9.6 9.6 0 0 1 12 7.85c.85 0 1.7.12 2.5.37 1.9-1.29 2.74-1.02 2.74-1.02.56 1.37.21 2.39.11 2.64.64.7.21.59.21 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85v2.73c0 .27.18.58.69.48A10 10 0 0 0 12 2Z'),
    X: icon('M18.9 2H22l-6.77 7.74L23.2 22h-6.24l-4.89-6.39L6.48 22H3.37l7.24-8.28L3 2h6.4l4.42 5.84L18.9 2Zm-1.1 17.8h1.73L8.47 4.08H6.61L17.8 19.8Z'),
    Telegram: icon('m21.5 3.5-3.1 16.1c-.23 1.14-.83 1.43-1.68.89l-4.63-3.41-2.24 2.16c-.25.25-.46.46-.94.46l.33-4.72 8.6-7.77c.37-.33-.08-.52-.57-.19L6.63 13.8l-4.54-1.42c-.99-.31-1.01-.99.2-1.47L20.05 3.2c.82-.3 1.54.2 1.45.3Z'),
} as const;

export const WIGGLE_CONFIG = { logoTruus: 4, socials: 5, jobHeading: 1, googleMap: 1, email: 1, whatsapp: 1 };

export const ANIMATION_CONFIG = {
    transitionScribble: { strokeWidthStart: '8%', strokeWidthMax: '31%', scale: 0.7, durationIn: 2.2, durationOut: 2.7 },
};