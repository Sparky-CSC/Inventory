// The columns an inventory list can show, on screen, on paper or in a
// spreadsheet. Each has { key, label, group, text(item), sort?(item), values?(item) };
// values is for the ones with several answers, so an item can be in several groups.

import { categoryLabel, detailSections, fieldValue, formatDetail, itemCategories, listCategories } from './categoryFields';

export const DEFAULT_COLUMNS = ['image', 'name', 'categories', 'status', 'condition', 'quantity', 'location', 'uid', 'actions'];

const STORAGE_KEY = 'theatre_inventory_list_columns';

/** The columns this device last had switched on. */
export function savedColumns() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (Array.isArray(saved) && saved.length) return saved;
  } catch {
    /* storage is blocked or unreadable: use the default */
  }
  return DEFAULT_COLUMNS;
}

export function saveColumns(keys) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(keys));
  } catch {
    /* the choice lasts until the page closes */
  }
}

const words = (value) => String(value || '').replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());
const money = (value) => (value || value === 0 ? `$${Number(value).toFixed(2)}` : '');
const day = (value) => formatDetail({ type: 'date' }, value);
const list = (values) => (values || []).filter(Boolean).join(', ');
const count = (item) => Number(item.quantity) || 0;

export const primaryPhoto = (item) => item.photos?.find((p) => p.is_primary) || item.photos?.[0];

/**
 * Every column these items can fill: the basics, then each category detail at
 * least one of them has an answer for.
 */
export function itemColumns(items = [], { containers = [], categories = [] } = {}) {
  const containerNames = new Map(containers.map((c) => [c.id, c.name]));
  const basics = [
    ['image', 'Image', (i) => primaryPhoto(i)?.url || ''],
    ['name', 'Name', (i) => i.name || ''],
    ['serial_number', 'Serial number', (i) => i.serial_number || ''],
    ['categories', 'Categories', (i) => list(itemCategories(i).map((slug) => categoryLabel(slug, categories)))],
    ['subcategory', 'Subcategory', (i) => i.subcategory || ''],
    ['status', 'Status', (i) => words(i.status)],
    ['condition', 'Condition', (i) => words(i.condition)],
    ['quantity', 'Quantity', (i) => String(i.quantity ?? ''), count],
    ['location', 'Location', (i) => i.location || ''],
    ['container', 'Container', (i) => containerNames.get(i.container_id) || ''],
    ['uid', 'ID number (UID)', (i) => i.uid || ''],
    ['description', 'Description', (i) => i.description || ''],
    ['notes', 'Notes', (i) => i.notes || ''],
    ['value', 'Value', (i) => money(i.value), (i) => Number(i.value) || 0],
    ['rental_rate', 'Rental rate per day', (i) => money(i.rental_rate), (i) => Number(i.rental_rate) || 0],
    ['acquisition_date', 'Acquired', (i) => day(i.acquisition_date), (i) => i.acquisition_date || ''],
    ['parts', 'Parts', (i) => list((i.parts || []).map((p) => p.name))],
    ['variants', 'Variants', (i) => list((i.variants || []).map((v) => `${v.size || v.sku || 'Variant'} (${v.quantity ?? 1})`))],
    ['productions', 'Productions', (i) => list((i.production_history || []).map((p) => p.production_name))],
    ['rented_to', 'Rented to', (i) => i.current_rental?.renter_name || ''],
    ['last_audited_at', 'Last counted', (i) => day(i.last_audited_at), (i) => i.last_audited_at || ''],
    ['qr_code', 'Own QR code or barcode', (i) => i.qr_code || ''],
    ['created_date', 'Added', (i) => day(i.created_date), (i) => i.created_date || ''],
    ['updated_date', 'Last changed', (i) => day(i.updated_date), (i) => i.updated_date || ''],
  ].map(([key, label, text, sort]) => ({ key, label, group: 'Basics', text, sort }));
  const basic = (key) => basics.find((c) => c.key === key);
  basic('categories').values = (i) => itemCategories(i).map((slug) => categoryLabel(slug, categories));
  basic('productions').values = (i) => (i.production_history || []).map((p) => p.production_name);

  const taken = new Set(basics.map((c) => c.key));
  const groups = new Map(listCategories(categories).map((c) => [c.value, []]));
  for (const item of items) {
    for (const section of detailSections(item, itemCategories(item), categories)) {
      for (const field of section.fields) {
        if (taken.has(field.key) || !formatDetail(field, fieldValue(item, field.key))) continue;
        taken.add(field.key);
        if (!groups.has(section.slug)) groups.set(section.slug, []);
        groups.get(section.slug).push({
          key: field.key,
          label: field.label,
          group: section.slug === '_other' ? 'Other details' : `${section.label} details`,
          text: (i) => formatDetail(field, fieldValue(i, field.key)),
          sort: field.type === 'number' ? (i) => Number(fieldValue(i, field.key)) || 0
            : field.type === 'date' ? (i) => fieldValue(i, field.key) || '' : undefined,
        });
      }
    }
  }
  return [...basics, ...[...groups.values()].flat()];
}

/** Sort order of two items by a column. Empty ones go last either way. */
export function compareBy(column, direction) {
  const value = column.sort || column.text;
  return (a, b) => {
    const emptyA = column.text(a) === '';
    const emptyB = column.text(b) === '';
    if (emptyA || emptyB) return emptyA - emptyB;
    const [x, y] = [value(a), value(b)];
    // Numbers in names count as numbers, so #2 comes before #10.
    const order = typeof x === 'number' ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true });
    return direction === 'desc' ? -order : order;
  };
}

/** Columns where nearly every item has its own answer, so groups would hold one item each. */
const NOT_GROUPS = ['image', 'name', 'serial_number', 'uid', 'qr_code', 'description', 'notes', 'parts', 'variants'];
export const canGroupBy = (column) => !NOT_GROUPS.includes(column.key);

/**
 * Items put under each answer to a column, in A to Z order, those without an
 * answer last: [{ label, items }]. An item with two categories is in both.
 */
export function groupItems(items, column) {
  const groups = new Map();
  for (const item of items) {
    const answers = [...new Set((column.values ? column.values(item) : [column.text(item)]).filter(Boolean))];
    for (const label of answers.length ? answers : ['']) {
      if (!groups.has(label)) groups.set(label, []);
      groups.get(label).push(item);
    }
  }
  return [...groups]
    .sort(([a], [b]) => (a === '') - (b === '') || a.localeCompare(b, undefined, { numeric: true }))
    .map(([label, members]) => ({ label: label || `No ${column.label.toLowerCase()}`, items: members }));
}

const csvCell = (value) => {
  // A leading = + - @ would run as a formula when the file is opened in a spreadsheet.
  const text = /^[=+\-@\t]/.test(value) && Number.isNaN(Number(value)) ? `'${value}` : value;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

/** Rows of text as a spreadsheet file (CSV). The first character tells Excel it is UTF-8. */
export const toCsv = (rows) => `\uFEFF${rows.map((row) => row.map(csvCell).join(',')).join('\r\n')}`;
