import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { InventoryItem } from '@/entities/InventoryItem';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { MAX_UNITS, buildUnits, copyOfItem, emptyUnit, newUnitGroup, serialProblem, unitBaseName, unitNumber, unitsOf } from '@/lib/units';
import UnitRows from './UnitRows';

/** Adds more of the same equipment as `item`. `onAdded` gets the item as it is afterwards. */
export default function AddUnitsDialog({ item, items, open, onOpenChange, onAdded }) {
  // A record that counts several becomes unit #1, and the rest get records of their own.
  const counted = Number(item.quantity) || 1;
  const startCount = Math.min(Math.max(counted - 1, 1), MAX_UNITS);
  const [count, setCount] = useState(String(startCount));
  const [units, setUnits] = useState([]);
  const [copyPhotos, setCopyPhotos] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  const resize = (text) => {
    setCount(text);
    const size = Math.min(Math.max(Math.floor(Number(text)) || 0, 0), MAX_UNITS);
    setUnits((prev) => Array.from({ length: size }, (_, i) => prev[i] || emptyUnit()));
  };

  useEffect(() => {
    if (!open) return;
    setUnits(Array.from({ length: startCount }, emptyUnit));
    setCount(String(startCount));
    setCopyPhotos(false);
    setError('');
  }, [open, startCount]);

  const highest = Math.max(1, ...unitsOf(item, items).map(unitNumber), unitNumber(item));
  const size = Number(count);
  const validCount = Number.isInteger(size) && size >= 1 && size <= MAX_UNITS;

  const save = async (event) => {
    event.preventDefault();
    event.stopPropagation();
    setIsSaving(true);
    setError('');
    try {
      // Read the latest list, in case someone else added units meanwhile.
      const all = await InventoryItem.list();
      const problem = serialProblem(units, all);
      if (problem) {
        setError(problem);
        return;
      }
      const fresh = all.find((other) => other.id === item.id) || item;
      const last = Math.max(1, ...unitsOf(fresh, all).map(unitNumber), unitNumber(fresh));
      const group = fresh.unit_group || newUnitGroup();
      let original = fresh;
      if (!fresh.unit_group || counted > 1) {
        original = await InventoryItem.update(item.id, {
          unit_group: group,
          name: unitNumber(fresh) ? fresh.name : `${unitBaseName(fresh.name)} #1`,
          quantity: 1,
        });
      }
      const template = { ...copyOfItem(fresh), condition: 'good', notes: '', photos: copyPhotos ? fresh.photos || [] : [] };
      await InventoryItem.bulkCreate(buildUnits(template, units, { group, firstNumber: last + 1 }));
      onOpenChange(false);
      onAdded(original);
    } catch (err) {
      console.error('Error adding units:', err);
      setError(err?.message || 'The units could not be added.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <form onSubmit={save} className="min-w-0 space-y-4">
          <DialogHeader>
            <DialogTitle>{counted > 1 ? 'Give each one its own record' : 'Add more of these'}</DialogTitle>
            <DialogDescription>
              {counted > 1
                ? `This record counts ${counted}. It becomes #1, and the others get a record each.`
                : 'Each one gets its own record with its own serial number, photos, condition, label and history.'}
              {' '}The category details and location are copied from this item.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="unit-count">How many to add</Label>
            <Input id="unit-count" type="number" min="1" max={MAX_UNITS} value={count} onChange={(e) => resize(e.target.value)} className="h-11 w-28 bg-base-100" />
            {!validCount && <p className="text-sm text-error-ink">Enter a number from 1 to {MAX_UNITS}.</p>}
          </div>
          {units.length > 0 && <UnitRows units={units} onChange={(update) => { setError(''); setUnits(update); }} firstNumber={highest + 1} />}
          {item.photos?.length > 0 && (
            <div className="flex items-start gap-2">
              <Checkbox id="unit-copy-photos" checked={copyPhotos} onCheckedChange={(checked) => setCopyPhotos(checked === true)} className="mt-0.5" />
              <Label htmlFor="unit-copy-photos" className="font-normal">Use this item&apos;s photos for units without their own</Label>
            </div>
          )}
          <p className="text-xs text-base-content/70">You can leave serial numbers and photos blank and add them later.</p>
          {error && <p role="alert" className="text-sm text-error-ink">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={isSaving || !validCount}>
              {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Add {validCount ? size : ''} {size === 1 ? 'unit' : 'units'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
