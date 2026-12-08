import '../css/app.css';

import { createInertiaApp } from '@inertiajs/react';
import { createRoot } from 'react-dom/client';
import type { ComponentType } from 'react';

createInertiaApp({
  resolve: (name) => {
    const pages = import.meta.glob<{ default: ComponentType<any> }>('./pages/**/*.tsx', { eager: true });
    console.log('Available pages:', Object.keys(pages)); // DEBUG LINE
    console.log('Looking for:', `./pages/${name}.tsx`); // DEBUG LINE
    return pages[`./pages/${name}.tsx`].default;
  },
  setup({ el, App, props }) {
    createRoot(el).render(<App {...props} />);
  },
});