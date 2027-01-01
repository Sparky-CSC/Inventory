import React, { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Loader2, Plus, X } from 'lucide-react';
import { Category } from '@/entities/Category';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  FIELD_LIBRARY, FIELD_TYPES, categorySlug, cleanFields, fieldsForCategory, libraryField, listCategories,
  makeFieldKey, suggestFields,
} from '@/lib/categoryFields';

const BLANK = { name: '', description: '', icon_name: 'Package', color: '#6B7280' };
// Choices are edited as one comma-separated line; the spaces go again on saving.
const editable = (field) =>
  field.options ? { ...field, options: field.options.map((o, i) => (i ? ` ${o.trim()}` : o)) } : field;
const typeLabel = (type) => FIELD_TYPES.find(([value]) => value === type)?.[1] || 'Group of sizes';

/**
 * Add or edit a category, including the details its items are asked for.
 *
 * `category` is null for a new one, a Category record, or
 * { name, builtIn: true } for a built-in category nobody has changed yet.
 */
export default function CategoryDialog({ open, onOpenChange, category = null, categories = [], onSaved }) {
  const isNew = !category;
  const isBuiltIn = Boolean(category?.builtIn);
  const [form, setForm] = useState(BLANK);
  const [fields, setFields] = useState([]);
  const [draft, setDraft] = useState({ label: '', type: 'text' });
  const [error, setError] = useState('');
  const [confirmEmpty, setConfirmEmpty] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm({ ...BLANK, ...Object.fromEntries(Object.keys(BLANK).map((k) => [k, category?.[k] || BLANK[k]])) });
    setFields(category ? fieldsForCategory(categorySlug(category.name), categories).map(editable) : []);
    setDraft({ label: '', type: 'text' });
    setError('');
    setConfirmEmpty(false);
    // Only when the dialog opens: a background refresh must not undo typing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const usedKeys = fields.map((f) => f.key);
  const suggestions = useMemo(() => suggestFields(form.name), [form.name]);
  const unusedSuggestions = suggestions.filter((f) => !usedKeys.includes(f.key));
  const moreFields = Object.keys(FIELD_LIBRARY)
    .filter((key) => !usedKeys.includes(key))
    .map(libraryField)
    .sort((a, b) => a.label.localeCompare(b.label));

  const change = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
  const addFields = (list) => {
    setConfirmEmpty(false);
    setFields((prev) => [...prev, ...list.filter((f) => !prev.some((p) => p.key === f.key)).map(editable)]);
  };
  const changeField = (index, patch) =>
    setFields((prev) => prev.map((f, i) => (i === index ? { ...f, ...patch } : f)));
  const moveField = (index, by) =>
    setFields((prev) => {
      const next = [...prev];
      [next[index], next[index + by]] = [next[index + by], next[index]];
      return next;
    });

  const addDraft = () => {
    const label = draft.label.trim();
    if (!label) return;
    if (fields.some((f) => f.label.toLowerCase() === label.toLowerCase())) {
      setError(`“${label}” is already on the list.`);
      return;
    }
    setError('');
    addFields([{ key: makeFieldKey(label, usedKeys), label, type: draft.type, ...(draft.type === 'choice' ? { options: [] } : {}) }]);
    setDraft({ label: '', type: draft.type });
  };

  const save = async (event) => {
    event.preventDefault();
    // This dialog can sit inside the item form; don't submit that one too.
    event.stopPropagation();
    const name = form.name.trim();
    const slug = categorySlug(name);
    if (!name) return setError('Give the category a name.');
    const taken = listCategories(categories).some((c) => c.value === slug) ||
      categories.some((c) => categorySlug(c.name) === slug);
    if (taken && (isNew || slug !== categorySlug(category.name))) {
      return setError(`There is already a category called “${name}”.`);
    }
    const unnamed = fields.find((f) => !f.label.trim());
    if (unnamed) return setError('One of the details has no name. Name it or remove it.');
    const emptyList = fields.find((f) => f.type === 'choice' && !(f.options || []).some((o) => o.trim()));
    if (emptyList) return setError(`Add the choices for “${emptyList.label}”, separated by commas.`);
    if (isNew && fields.length === 0 && !confirmEmpty) {
      setError('');
      return setConfirmEmpty(true);
    }

    setError('');
    setSaving(true);
    try {
      const payload = { ...form, name, detail_fields: cleanFields(fields) };
      const record = isNew || isBuiltIn
        ? await Category.create({ ...payload, is_active: true })
        : await Category.update(category.id, payload);
      await onSaved?.(record);
      onOpenChange(false);
    } catch (err) {
      console.error('Failed to save category', err);
      setError(`The category could not be saved. ${err.message || ''}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isNew ? 'New category' : `Edit ${category.name}`}</DialogTitle>
          <DialogDescription>
            Name it, then choose what to record about its items.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="cat-name">Name</Label>
              <Input
                id="cat-name"
                value={form.name}
                onChange={(e) => change('name', e.target.value)}
                disabled={isBuiltIn}
                placeholder="e.g., Rigging, Wigs, Projectors"
                autoComplete="off"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="cat-color">Color</Label>
                <Input id="cat-color" type="color" value={form.color} onChange={(e) => change('color', e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cat-icon">Icon name</Label>
                <Input id="cat-icon" value={form.icon_name} onChange={(e) => change('icon_name', e.target.value)} placeholder="e.g., Shirt" />
              </div>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="cat-desc">Description</Label>
            <Textarea id="cat-desc" rows={2} value={form.description} onChange={(e) => change('description', e.target.value)} />
          </div>

          <section aria-labelledby="cat-details-title" className="space-y-3 border-t border-base-300 pt-4">
            <div>
              <h3 id="cat-details-title" className="font-semibold">What details should be recorded for these items?</h3>
              <p className="text-sm text-base-content/70">
                Name, description, condition, status, quantity, location, photos and notes are on every item already.
              </p>
            </div>

            {fields.length > 0 && (
              <ol className="space-y-2">
                {fields.map((field, index) => (
                  <li key={field.key} className="rounded-lg border border-base-300 p-2 space-y-2">
                    <div className="flex items-center gap-1">
                      <Input
                        aria-label={`Name of detail ${index + 1}`}
                        value={field.label}
                        onChange={(e) => changeField(index, { label: e.target.value })}
                        className="flex-1 min-w-0"
                      />
                      <span className="hidden sm:inline w-28 px-2 text-xs text-base-content/70">{typeLabel(field.type)}</span>
                      <Button type="button" variant="ghost" size="icon" aria-label={`Move ${field.label} up`} disabled={index === 0} onClick={() => moveField(index, -1)}>
                        <ArrowUp className="w-4 h-4" />
                      </Button>
                      <Button type="button" variant="ghost" size="icon" aria-label={`Move ${field.label} down`} disabled={index === fields.length - 1} onClick={() => moveField(index, 1)}>
                        <ArrowDown className="w-4 h-4" />
                      </Button>
                      <Button type="button" variant="ghost" size="icon" aria-label={`Remove ${field.label}`} onClick={() => setFields((prev) => prev.filter((_, i) => i !== index))}>
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                    {field.type === 'choice' && (
                      <Input
                        aria-label={`Choices for ${field.label}, separated by commas`}
                        placeholder="Choices, separated by commas"
                        value={(field.options || []).join(',')}
                        onChange={(e) => changeField(index, { options: e.target.value.split(',') })}
                        className="text-sm"
                      />
                    )}
                    {field.type === 'number' && (
                      <Input
                        aria-label={`Unit for ${field.label}`}
                        placeholder="Unit, e.g., lb (optional)"
                        value={field.unit || ''}
                        onChange={(e) => changeField(index, { unit: e.target.value })}
                        className="text-sm sm:w-56"
                      />
                    )}
                  </li>
                ))}
              </ol>
            )}

            {unusedSuggestions.length > 0 && (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium">{form.name.trim() ? `Suggested for ${form.name.trim()}` : 'Common details'}</p>
                  <Button type="button" variant="link" size="sm" className="h-auto p-0" onClick={() => addFields(unusedSuggestions)}>
                    Add all {unusedSuggestions.length}
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {unusedSuggestions.map((field) => (
                    <Button key={field.key} type="button" variant="outline" size="sm" onClick={() => addFields([field])}>
                      <Plus className="w-3 h-3 mr-1" /> {field.label}
                    </Button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-[1fr_10rem_auto] gap-2 items-end">
              <div className="space-y-1">
                <Label htmlFor="cat-new-detail">Add your own</Label>
                <Input
                  id="cat-new-detail"
                  value={draft.label}
                  onChange={(e) => setDraft({ ...draft, label: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addDraft();
                    }
                  }}
                  placeholder="e.g., Thread count"
                  autoComplete="off"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="cat-new-type">Kind of answer</Label>
                <Select value={draft.type} onValueChange={(type) => setDraft({ ...draft, type })}>
                  <SelectTrigger id="cat-new-type" className="h-11"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {FIELD_TYPES.map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <Button type="button" variant="outline" onClick={addDraft} disabled={!draft.label.trim()}>Add detail</Button>
            </div>

            <Select value="" onValueChange={(key) => addFields([libraryField(key)])}>
              <SelectTrigger aria-label="Add from the full list of details"><SelectValue placeholder="Or pick from the full list…" /></SelectTrigger>
              <SelectContent>
                {moreFields.map((field) => <SelectItem key={field.key} value={field.key}>{field.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </section>

          {error && <p role="alert" className="text-sm text-error-ink">{error}</p>}
          {confirmEmpty && (
            <p role="alert" className="text-sm text-warning-ink">
              No details chosen yet. Add some above, or save without any and choose them later in Manage Categories.
            </p>
          )}
          <div className="flex justify-end gap-3">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving} className="bg-primary hover:bg-primary-focus text-primary-content">
              {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {confirmEmpty ? 'Save without details' : 'Save category'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
