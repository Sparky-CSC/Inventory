import React, { useState } from 'react';
import { Camera, Loader2, X } from 'lucide-react';
import { UploadFile } from '@/integrations/Core';
import { Input } from '@/components/ui/input';

/** One line per unit: its serial number and its own photos. Both can wait until later. */
export default function UnitRows({ units, onChange, firstNumber = 1 }) {
  const [busyRow, setBusyRow] = useState(-1);
  const [error, setError] = useState('');

  const change = (index, patch) => onChange((prev) => prev.map((unit, i) => (i === index ? { ...unit, ...patch(unit) } : unit)));

  const addPhotos = async (index, event) => {
    const files = Array.from(event.target.files);
    event.target.value = '';
    setBusyRow(index);
    setError('');
    try {
      for (const file of files) {
        const { file_url } = await UploadFile({ file });
        change(index, (unit) => ({
          photos: [...unit.photos, {
            url: file_url, caption: '', is_primary: unit.photos.length === 0, upload_date: new Date().toISOString().split('T')[0],
          }],
        }));
      }
    } catch (err) {
      console.error('Error uploading unit photo:', err);
      setError(err?.message || 'The photo could not be uploaded.');
    } finally {
      setBusyRow(-1);
    }
  };

  return (
    <div className="space-y-2">
      <ul className="max-h-80 space-y-2 overflow-y-auto p-1">
        {units.map((unit, index) => {
          const number = firstNumber + index;
          return (
            <li key={number} className="flex flex-wrap items-center gap-2">
              <span className="w-9 flex-shrink-0 text-sm font-semibold">#{number}</span>
              <Input
                aria-label={`Serial number for #${number}`}
                placeholder="Serial number"
                value={unit.serial_number}
                onChange={(e) => { const { value } = e.target; change(index, () => ({ serial_number: value })); }}
                // Handheld scanners press Enter after each code: go to the next line.
                onKeyDown={(e) => {
                  if (e.key !== 'Enter') return;
                  e.preventDefault();
                  e.currentTarget.closest('li').nextElementSibling?.querySelector('input')?.focus();
                }}
                className="h-11 min-w-0 flex-1 bg-base-100"
              />
              <label className={`inline-flex h-11 flex-shrink-0 cursor-pointer items-center gap-2 rounded-md border border-base-300 bg-base-100 px-3 text-sm focus-within:ring-2 focus-within:ring-primary ${busyRow >= 0 ? 'opacity-60' : ''}`}>
                {busyRow === index ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
                Photo
                <input type="file" accept="image/*" multiple disabled={busyRow >= 0} aria-label={`Photos for #${number}`} className="sr-only" onChange={(e) => addPhotos(index, e)} />
              </label>
              {unit.photos.length > 0 && (
                <div className="flex w-full flex-wrap gap-2 pl-11">
                  {unit.photos.map((photo, i) => (
                    <div key={photo.url} className="relative">
                      <img src={photo.url} alt={`#${number}, photo ${i + 1}`} className="h-14 w-14 rounded object-cover" />
                      <button
                        type="button"
                        aria-label={`Remove photo ${i + 1} from #${number}`}
                        onClick={() => change(index, (u) => ({
                          photos: u.photos.filter((_, n) => n !== i).map((p, n) => ({ ...p, is_primary: n === 0 })),
                        }))}
                        className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full border border-base-300 bg-base-100"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {error && <p role="alert" className="text-sm text-error-ink">{error}</p>}
    </div>
  );
}
