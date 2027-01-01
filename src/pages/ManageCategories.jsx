import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Edit, Package, PlusCircle, RotateCcw, Tag, Trash2 } from 'lucide-react';
import { Category } from '@/entities/Category';
import { Subcategory } from '@/entities/Subcategory';
import CategoryDialog from '@/components/inventory/CategoryDialog';
import { useData } from '@/components/shared/DataManager';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import {
  BUILT_IN_CATEGORIES, categorySlug, fieldsForCategory, itemCategories, listCategories,
  readyMadeSubcategories, subcategoriesOf,
} from '@/lib/categoryFields';
import { createPageUrl } from '@/utils';

const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;

export default function ManageCategories() {
  const { items } = useData();
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [openSlug, setOpenSlug] = useState(null);
  const [categoryDialog, setCategoryDialog] = useState({ open: false, category: null });
  const [subDialog, setSubDialog] = useState({ open: false, record: null, parent: '' });
  const [toDelete, setToDelete] = useState(null);

  const load = useCallback(async () => {
    try {
      const [cats, subs] = await Promise.all([Category.list('name'), Subcategory.list('name')]);
      setCategories(cats);
      setSubcategories(subs);
      setError('');
    } catch (err) {
      console.error('Failed to load categories', err);
      setError('The categories could not be loaded. Check your connection and try again.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Built-in categories have no record until someone changes them.
  const builtInSlugs = BUILT_IN_CATEGORIES.map((c) => c.value);
  const rows = [
    ...BUILT_IN_CATEGORIES.map((c) => {
      const record = categories.find((r) => categorySlug(r.name) === c.value);
      return record
        ? { ...record, slug: c.value, isBuiltIn: true }
        : { name: c.label, slug: c.value, color: '#6B7280', isBuiltIn: true, builtIn: true };
    }),
    ...categories
      .map((c) => ({ ...c, slug: categorySlug(c.name) }))
      .filter((c) => !builtInSlugs.includes(c.slug)),
  ];
  const slugs = new Set(rows.map((r) => r.slug));
  const unfiled = subcategories.filter((s) => !slugs.has(categorySlug(s.category_name)));

  const remove = async () => {
    const { kind, record } = toDelete;
    try {
      await (kind === 'category' ? Category : Subcategory).delete(record.id);
      await load();
    } catch (err) {
      console.error('Failed to delete', err);
      setError(`“${record.name}” could not be removed. ${err.message || ''}`);
    } finally {
      setToDelete(null);
    }
  };

  const subcategoryRow = (sub) => (
    <li key={sub.id} className="flex items-center justify-between gap-2 rounded-md bg-base-200/60 pl-3">
      <span className="min-w-0 break-words">{sub.name}</span>
      <span className="flex shrink-0">
        <Button aria-label={`Edit ${sub.name}`} variant="ghost" size="icon" onClick={() => setSubDialog({ open: true, record: sub, parent: sub.category_name })}>
          <Edit className="w-4 h-4" />
        </Button>
        <Button aria-label={`Delete ${sub.name}`} variant="ghost" size="icon" onClick={() => setToDelete({ kind: 'subcategory', record: sub })}>
          <Trash2 className="w-4 h-4 text-[var(--color-error)]" />
        </Button>
      </span>
    </li>
  );

  return (
    <div className="min-h-screen bg-base-100 p-4 sm:p-6 lg:p-8">
      <div className="max-w-3xl mx-auto">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl lg:text-4xl font-bold text-base-content mb-2 flex items-center gap-3">
              <Tag className="w-8 h-8 text-primary" />
              Manage Categories
            </h1>
            <p className="text-base-content/70">Tap a category to see its subcategories and the details its items ask for.</p>
          </div>
          <Button onClick={() => setCategoryDialog({ open: true, category: null })}>
            <PlusCircle className="w-4 h-4 mr-2" /> New category
          </Button>
        </div>

        {error && <p role="alert" className="mb-4 text-sm text-error-ink">{error}</p>}

        {isLoading ? (
          <div className="space-y-3">
            {Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-16 w-full bg-base-300" />)}
          </div>
        ) : (
          <ul className="space-y-3">
            {rows.map((cat) => {
              const isOpen = openSlug === cat.slug;
              const ready = readyMadeSubcategories(cat.slug, categories);
              const added = subcategoriesOf(cat.slug, subcategories).filter((s) => !ready.includes(s.name));
              const fields = fieldsForCategory(cat.slug, categories);
              const itemCount = items.filter((item) => itemCategories(item).includes(cat.slug)).length;
              return (
                <li key={cat.slug} className="rounded-lg border border-base-300 bg-base-100 shadow-sm">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`category-${cat.slug}`}
                    onClick={() => setOpenSlug(isOpen ? null : cat.slug)}
                    className="flex w-full items-center gap-3 rounded-lg p-4 text-left hover:bg-base-200/60"
                  >
                    <span className="w-9 h-9 shrink-0 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${cat.color || '#6B7280'}20` }}>
                      <Package className="w-5 h-5" style={{ color: cat.color || '#6B7280' }} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-base-content">{cat.name}</span>
                      <span className="block text-sm text-base-content/70">
                        {plural(ready.length + added.length, 'subcategory', 'subcategories')}, {plural(fields.length, 'detail', 'details')}, {plural(itemCount, 'item', 'items')}
                      </span>
                    </span>
                    <ChevronDown className={`w-5 h-5 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {isOpen && (
                    <div id={`category-${cat.slug}`} className="space-y-5 border-t border-base-300 p-4">
                      {cat.description && <p className="text-sm text-base-content/80">{cat.description}</p>}

                      <section>
                        <h2 className="mb-2 font-semibold">Subcategories</h2>
                        {ready.length + added.length === 0 && <p className="text-sm text-base-content/70">None yet.</p>}
                        {ready.length > 0 && (
                          <ul className="mb-2 flex flex-wrap gap-2">
                            {ready.map((name) => <li key={name} className="rounded-md border border-base-300 px-2 py-1 text-sm">{name}</li>)}
                          </ul>
                        )}
                        {added.length > 0 && <ul className="space-y-2">{added.map(subcategoryRow)}</ul>}
                        <Button variant="outline" size="sm" className="mt-3" onClick={() => setSubDialog({ open: true, record: null, parent: cat.name })}>
                          <PlusCircle className="w-4 h-4 mr-2" /> Add subcategory
                        </Button>
                      </section>

                      <section>
                        <h2 className="mb-2 font-semibold">Details asked for</h2>
                        <p className="text-sm text-base-content/80">
                          {fields.length ? fields.map((f) => f.label).join(', ') : 'None yet. Edit the category to choose some.'}
                        </p>
                      </section>

                      <div className="flex flex-wrap gap-2 border-t border-base-300 pt-4">
                        <Button onClick={() => setCategoryDialog({ open: true, category: cat })}>
                          <Edit className="w-4 h-4 mr-2" /> Edit category
                        </Button>
                        {itemCount > 0 && (
                          <Button variant="outline" asChild>
                            <Link to={createPageUrl(`Inventory?category=${encodeURIComponent(cat.slug)}`)}>View {plural(itemCount, 'item', 'items')}</Link>
                          </Button>
                        )}
                        {!cat.builtIn && (
                          <Button variant="ghost" onClick={() => setToDelete({ kind: 'category', record: cat })}>
                            {cat.isBuiltIn ? <RotateCcw className="w-4 h-4 mr-2" /> : <Trash2 className="w-4 h-4 mr-2" />}
                            {cat.isBuiltIn ? 'Reset to original' : 'Delete'}
                          </Button>
                        )}
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {unfiled.length > 0 && (
          <section className="mt-8">
            <h2 className="mb-2 font-semibold">Subcategories without a category</h2>
            <p className="mb-3 text-sm text-base-content/70">Their category was renamed or deleted. Edit one to file it again.</p>
            <ul className="space-y-2">{unfiled.map(subcategoryRow)}</ul>
          </section>
        )}
      </div>

      <CategoryDialog
        open={categoryDialog.open}
        onOpenChange={(open) => setCategoryDialog((prev) => ({ ...prev, open }))}
        category={categoryDialog.category}
        categories={categories}
        onSaved={async (record) => {
          await load();
          setOpenSlug(categorySlug(record.name));
        }}
      />
      <SubcategoryDialog
        {...subDialog}
        onOpenChange={(open) => setSubDialog((prev) => ({ ...prev, open }))}
        categories={listCategories(categories)}
        isTaken={(name, parent, id) =>
          readyMadeSubcategories(categorySlug(parent), categories).some((n) => n.toLowerCase() === name.toLowerCase()) ||
          subcategoriesOf(categorySlug(parent), subcategories).some((s) => s.id !== id && s.name.toLowerCase() === name.toLowerCase())}
        onSaved={async (parent) => {
          await load();
          setOpenSlug(categorySlug(parent));
        }}
      />

      <AlertDialog open={Boolean(toDelete)} onOpenChange={(open) => !open && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {toDelete?.record.isBuiltIn ? `Reset ${toDelete.record.name}?` : `Delete ${toDelete?.record.name}?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {toDelete?.record.isBuiltIn
                ? 'It goes back to asking for its original details. Anything already recorded on items is kept.'
                : 'This cannot be undone. Anything already recorded on items is kept.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={remove} className="bg-error hover:bg-error-focus text-error-content">
              {toDelete?.record.isBuiltIn ? 'Reset' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function SubcategoryDialog({ open, onOpenChange, record, parent, categories, isTaken, onSaved }) {
  const [form, setForm] = useState({ name: '', description: '', category_name: '' });
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setForm({ name: record?.name || '', description: record?.description || '', category_name: parent });
    setError('');
  }, [open, record, parent]);

  const save = async (event) => {
    event.preventDefault();
    const name = form.name.trim();
    if (!name) return setError('Give the subcategory a name.');
    if (!categories.some((c) => c.value === categorySlug(form.category_name))) return setError('Choose the category it belongs to.');
    if (isTaken(name, form.category_name, record?.id)) return setError(`“${name}” is already in that category.`);
    try {
      const payload = { ...form, name };
      if (record) await Subcategory.update(record.id, payload);
      else await Subcategory.create({ ...payload, is_active: true, sort_order: 0 });
      await onSaved(form.category_name);
      onOpenChange(false);
    } catch (err) {
      console.error('Failed to save subcategory', err);
      setError(`The subcategory could not be saved. ${err.message || ''}`);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{record ? `Edit ${record.name}` : 'New subcategory'}</DialogTitle>
          <DialogDescription>It becomes a choice when adding an item in this category.</DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="subcat-name">Name</Label>
            <Input id="subcat-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoComplete="off" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="subcat-parent">Category</Label>
            <Select
              value={categorySlug(form.category_name)}
              onValueChange={(slug) => setForm({ ...form, category_name: categories.find((c) => c.value === slug)?.label || '' })}
            >
              <SelectTrigger id="subcat-parent"><SelectValue placeholder="Choose a category" /></SelectTrigger>
              <SelectContent>
                {categories.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="subcat-desc">Description</Label>
            <Textarea id="subcat-desc" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          {error && <p role="alert" className="text-sm text-error-ink">{error}</p>}
          <div className="flex justify-end gap-3">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit">Save subcategory</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
