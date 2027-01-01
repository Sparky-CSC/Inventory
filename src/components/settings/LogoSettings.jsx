import React, { useRef, useState } from 'react';
import { Loader2, Trash2, Upload } from 'lucide-react';
import { UploadFile } from '@/integrations/Core';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import Brand, { showsAppName } from '@/components/shared/Brand';

const CHECKERBOARD = 'repeating-conic-gradient(#d4d4d4 0% 25%, #fff 0% 50%) 50% / 16px 16px';

function LogoPicker({ label, hint, url, disabled, onChange }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const upload = async (event) => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const { file_url } = await UploadFile({ file, keepTransparency: true });
      await onChange(file_url);
    } catch (err) {
      console.error('Error uploading logo:', err);
      setError(err?.message || 'The logo could not be uploaded.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{label}</p>
      <div className="flex flex-wrap items-center gap-3">
        {url && [['light', '#fff'], ['dark', '#1f2937'], ['checkerboard', CHECKERBOARD]].map(([name, background]) => (
          <div key={name} className="h-20 w-20 rounded-xl border border-base-300 p-2" style={{ background }}>
            <img src={url} alt={`${label} on a ${name} background`} className="h-full w-full object-contain" />
          </div>
        ))}
        <input ref={input} type="file" accept="image/png,image/jpeg,image/svg+xml,image/webp" aria-label={`${label} file`} className="hidden" onChange={upload} />
        <Button type="button" variant="outline" disabled={disabled || busy} onClick={() => input.current?.click()}>
          {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
          {url ? 'Replace' : 'Upload'}<span className="sr-only"> {label}</span>
        </Button>
        {url && (
          <Button type="button" variant="ghost" className="text-error-ink" disabled={disabled || busy} onClick={() => onChange('')}>
            <Trash2 className="mr-2 h-4 w-4" /> Remove<span className="sr-only"> {label}</span>
          </Button>
        )}
      </div>
      {error && <p role="alert" className="text-sm text-error-ink">{error}</p>}
      <p className="text-xs text-base-content/70">{hint}</p>
    </div>
  );
}

const SHAPES = [
  ['square', 'Square icon', 'A badge or symbol, shown beside the name'],
  ['wide', 'Wide logo', 'A wordmark that already includes the name'],
];

/** Everything about the app's logo. `onSave` takes the settings to change. */
export default function LogoSettings({ settings, disabled, onSave }) {
  const shape = settings.logoShape === 'wide' ? 'wide' : 'square';
  return (
    <div className="space-y-6 border-t border-base-300 pt-6">
      <LogoPicker
        label="App logo"
        url={settings.logoUrl}
        disabled={disabled}
        onChange={(logoUrl) => onSave({ logoUrl })}
        hint="Shown in the sidebar, at the top of the screen on phones, on the sign-in page and in the browser tab. A PNG or SVG with a transparent background works best, at least 256 pixels tall."
      />

      {settings.logoUrl && (
        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-3">
            <p id="logo-shape" className="text-sm font-medium">Logo shape</p>
            <div role="group" aria-labelledby="logo-shape" className="grid grid-cols-2 gap-2">
              {SHAPES.map(([value, name, blurb]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={shape === value}
                  disabled={disabled}
                  onClick={() => onSave({ logoShape: value, logoShowName: value === 'square' })}
                  className={`rounded-lg border p-3 text-left disabled:opacity-60 ${shape === value ? 'border-primary bg-primary/10' : 'border-base-300 bg-base-100'}`}
                >
                  <span className="block text-sm font-semibold">{name}</span>
                  <span className="block text-xs text-base-content/70">{blurb}</span>
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <Switch id="logo-name" checked={showsAppName(settings)} disabled={disabled} onCheckedChange={(logoShowName) => onSave({ logoShowName })} />
              <Label htmlFor="logo-name">Show the app name next to the logo</Label>
            </div>
            <div className="flex items-center gap-2">
              <Switch id="logo-tab" checked={settings.logoInTab !== false} disabled={disabled} onCheckedChange={(logoInTab) => onSave({ logoInTab })} />
              <Label htmlFor="logo-tab">Use the logo as the browser tab icon</Label>
            </div>
          </div>
          <div className="space-y-3">
            <p className="text-sm font-medium">Preview</p>
            <div className="w-64 max-w-full rounded-xl border border-base-300 p-4" style={{ backgroundColor: 'var(--base-200)' }}>
              <Brand settings={settings} />
            </div>
            <p className="text-xs text-base-content/70">This is how the top of the sidebar will look.</p>
          </div>
        </div>
      )}

      <LogoPicker
        label="Logo for printing (optional)"
        url={settings.printLogoUrl}
        disabled={disabled}
        onChange={(printLogoUrl) => onSave({ printLogoUrl })}
        hint="Used on labels, hang tags, quotes and invoices. A solid black version prints best on label and receipt printers. Without one, the app logo is printed."
      />
    </div>
  );
}
