import type { ImgHTMLAttributes } from 'react';

export default function ApplicationLogo(props: ImgHTMLAttributes<HTMLImageElement>) {
    return <img {...props} src="/images/mantaho-logo.png" alt="Mantaho" />;
}
