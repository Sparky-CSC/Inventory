import React from 'react';
import { Drama } from 'lucide-react';

/** A wide logo usually spells out the name, so the name is hidden unless asked for. */
export const showsAppName = (settings) =>
  !settings.logoUrl || (settings.logoShowName ?? settings.logoShape !== 'wide');

/** The logo, name and subtitle at the top of the sidebar. */
export default function Brand({ settings }) {
  const { logoUrl, appName, sidebarSubtitle } = settings;
  const wide = Boolean(logoUrl) && settings.logoShape === 'wide';
  const showName = showsAppName(settings);
  return (
    <div className={`flex min-w-0 ${wide ? 'flex-col gap-1' : 'items-center gap-3'}`}>
      {logoUrl ? (
        <img
          src={logoUrl}
          alt={showName ? '' : appName}
          className={`object-contain ${wide ? 'h-10 max-w-full object-left self-start' : 'h-10 w-10 flex-shrink-0 rounded-lg'}`}
        />
      ) : (
        <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center flex-shrink-0">
          <Drama className="w-6 h-6 text-primary-content" />
        </div>
      )}
      <div className="min-w-0">
        {showName && <p className="text-lg font-bold text-base-content truncate">{appName}</p>}
        <p className="text-xs text-primary-ink font-medium truncate">{sidebarSubtitle}</p>
      </div>
    </div>
  );
}

/** The logo and name above the sign-in and join forms. */
export function PublicBrand({ appInfo, title }) {
  return (
    <div className="text-center mb-8">
      {appInfo.logoUrl ? (
        <img src={appInfo.logoUrl} alt="" className="mx-auto h-16 max-w-full object-contain mb-4" />
      ) : (
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary shadow-md">
          <Drama className="h-9 w-9 text-primary-content" aria-hidden="true" />
        </div>
      )}
      <h1 className="text-2xl font-bold text-base-content text-balance">{title}</h1>
    </div>
  );
}

const DEFAULT_ICON = './icons/icon.svg';

/** Show the logo in the browser tab, or the app's own icon when `logoUrl` is empty. */
export function setTabIcon(logoUrl) {
  const link = document.querySelector('link[rel="icon"]');
  if (!link) return;
  const apply = (href) => {
    link.removeAttribute('type');
    link.href = href;
  };
  link.dataset.logo = logoUrl || '';
  if (!logoUrl) {
    apply(DEFAULT_ICON);
    return;
  }
  // Drawn onto a square first, so a logo that isn't square keeps its shape.
  const image = new Image();
  image.crossOrigin = 'anonymous';
  image.onload = () => {
    if (link.dataset.logo !== logoUrl) return;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    const scale = Math.min(64 / (image.naturalWidth || 64), 64 / (image.naturalHeight || 64));
    const w = (image.naturalWidth || 64) * scale;
    const h = (image.naturalHeight || 64) * scale;
    canvas.getContext('2d').drawImage(image, (64 - w) / 2, (64 - h) / 2, w, h);
    try {
      apply(canvas.toDataURL('image/png'));
    } catch {
      apply(logoUrl);
    }
  };
  image.onerror = () => link.dataset.logo === logoUrl && apply(DEFAULT_ICON);
  image.src = logoUrl;
}
