// Several of the same equipment. Each unit is an ordinary inventory item with
// its own UID, serial number, photos and history, so labels, rentals and counts
// work on one unit at a time. Units share a `unit_group` and are named
// "Source Four 26° #1", "#2" and so on.

import { generateItemUid } from './itemCodes';

export const MAX_UNITS = 100;

const NUMBER = /\s*#(\d+)$/;
export const unitBaseName = (name) => String(name || '').replace(NUMBER, '').trim();
export const unitNumber = (item) => Number(String(item?.name || '').match(NUMBER)?.[1]) || 0;

/** Every unit in the same group as `item`, itself included, in number order. */
export const unitsOf = (item, items = []) =>
  item?.unit_group
    ? items
        .filter((other) => other.unit_group === item.unit_group)
        .sort((a, b) => unitNumber(a) - unitNumber(b) || String(a.name).localeCompare(String(b.name)))
    : [];

// True of one physical item only, so never carried over to another.
const OWN_DETAILS = ['last_inspected', 'next_inspection', 'inspected_by', 'lamp_hours'];

/** What a copy of `item` starts with: its description, but nothing that belongs to that one alone. */
export function copyOfItem(item) {
  const copy = { ...item };
  ['id', 'created_date', 'updated_date', 'created_by', 'uid', 'qr_code', 'serial_number', 'photos', 'current_rental',
    'pull_status', 'last_audited_at', 'last_audited_location', 'last_cleaned', 'production_history', 'unit_group',
  ].forEach((key) => delete copy[key]);
  copy.name = unitBaseName(item.name);
  copy.status = 'available';
  copy.details = Object.fromEntries(Object.entries(item.details || {}).filter(([key]) => !OWN_DETAILS.includes(key)));
  copy.variants = (item.variants || []).map((variant) => ({ ...variant, sku: '' }));
  return copy;
}

export const newUnitGroup = () => crypto.randomUUID();
export const emptyUnit = () => ({ serial_number: '', photos: [] });

/** New records made from `template`, one for each of `units` ({ serial_number, photos }). */
export const buildUnits = (template, units, { group, firstNumber }) =>
  units.map((unit, index) => ({
    ...template,
    name: `${unitBaseName(template.name)} #${firstNumber + index}`,
    unit_group: group,
    uid: generateItemUid(template.categories?.[0] || template.category),
    qr_code: '',
    quantity: 1,
    serial_number: unit.serial_number.trim(),
    photos: unit.photos.length ? unit.photos : template.photos || [],
  }));

/** The first serial number entered twice, or already on another item. Empty when all are fine. */
export function serialProblem(units, items = []) {
  const taken = new Map(items.filter((i) => i.serial_number).map((i) => [i.serial_number.trim().toLowerCase(), i.name]));
  for (const { serial_number } of units) {
    const serial = serial_number.trim();
    if (!serial) continue;
    const owner = taken.get(serial.toLowerCase());
    if (owner === true) return `Serial number ${serial} is entered twice.`;
    if (owner) return `Serial number ${serial} is already on “${owner}”.`;
    taken.set(serial.toLowerCase(), true);
  }
  return '';
}
