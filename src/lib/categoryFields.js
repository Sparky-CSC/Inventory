// Which details are asked for, per category.
//
//  - FIELD_LIBRARY        every ready-made detail (label, kind of answer, choices)
//  - BUILT_IN_CATEGORIES  the categories the app comes with and their details
//  - a Category record can carry its own `detail_fields`, which replace the
//    built-in list for that category (Manage Categories writes these)
//
// Answers are stored on the item in `details`, keyed by the field's key. The
// few details items have always had (colour, size, serial number …) stay in
// their original top-level place, so older items, labels and filters still work.

export const TIME_PERIODS = [
  'Ancient', 'Medieval (500-1500)', 'Renaissance (1400-1600)', 'Baroque (1600-1750)',
  'Colonial (1600-1800)', 'Georgian (1714-1830)', 'Victorian (1837-1901)', 'Edwardian (1901-1910)',
  '1910s', '1920s', '1930s', '1940s', '1950s', '1960s', '1970s', '1980s', '1990s', '2000s',
  'Contemporary', 'Futuristic', 'Fantasy', 'Timeless',
];

/** Details stored directly on the item rather than in `details`. */
export const CORE_KEYS = [
  'color', 'material', 'size', 'dimensions', 'measurements', 'time_period', 'style',
  'model_number', 'serial_number', 'last_cleaned',
];

export const MEASUREMENTS = [
  ['chest', 'Chest / bust'], ['waist', 'Waist'], ['hips', 'Hips'], ['shoulder', 'Shoulder'],
  ['neck', 'Neck'], ['sleeve', 'Sleeve'], ['inseam', 'Inseam'], ['length', 'Length'],
];

/** Kinds of answer a detail can have. `measurements` is only used by the library. */
export const FIELD_TYPES = [
  ['text', 'Short text'],
  ['long', 'Long text'],
  ['number', 'Number'],
  ['date', 'Date'],
  ['choice', 'Pick from a list'],
  ['yesno', 'Yes / No'],
];

const text = (label, placeholder = '') => ({ label, type: 'text', placeholder });
const number = (label, unit = '') => ({ label, type: 'number', unit });
const choice = (label, ...options) => ({ label, type: 'choice', options });
const date = (label) => ({ label, type: 'date' });
const yesno = (label) => ({ label, type: 'yesno' });

export const FIELD_LIBRARY = {
  // General
  manufacturer: text('Manufacturer', 'e.g., ETC, Shure, DeWalt'),
  model_number: text('Model', 'e.g., Source Four, SM58'),
  serial_number: text('Serial number'),
  color: text('Color', 'e.g., Deep red'),
  material: text('Material', 'e.g., Silk, oak, steel'),
  size: text('Size', 'e.g., M, 38R, shoe 9'),
  dimensions: text('Dimensions', 'W × H × D'),
  weight: number('Weight', 'lb'),
  time_period: { ...choice('Time period', ...TIME_PERIODS) },
  style: text('Style', 'e.g., Art Deco, Gothic, Formal'),
  pattern: text('Pattern', 'e.g., Plaid, floral, stripes'),
  accessories: text('Included accessories', 'e.g., C-clamp, case, cable'),
  care: choice('Cleaning and care', 'Machine wash', 'Hand wash', 'Dry clean only', 'Steam only', 'Spot clean', 'Do not clean'),
  last_cleaned: date('Last cleaned'),
  fragile: yesno('Fragile'),
  built_for: text('Built for production', 'e.g., Our Town, 2024'),

  // Power, safety and upkeep
  wattage: number('Wattage', 'W'),
  voltage: choice('Voltage', '120 V', '208 V', '240 V', '120–240 V', 'Low voltage / battery'),
  power_source: choice('Power source', 'Plug-in', 'Rechargeable battery', 'Disposable batteries', 'Phantom power', 'Compressed air', 'Gas', 'None'),
  load_rating: text('Load rating', 'e.g., WLL 1,000 lb'),
  last_inspected: date('Last inspected'),
  next_inspection: date('Next inspection due'),
  training_required: yesno('Training required to use'),
  flame_treatment: choice('Flame retardant', 'Inherently flame retardant (IFR)', 'Treated', 'Not treated', 'Unknown'),
  flame_treatment_date: date('Flame treatment or test date'),

  // Lighting
  instrument_type: choice('Type of instrument', 'Ellipsoidal (ERS)', 'Fresnel', 'PAR', 'PC (plano-convex)', 'Cyc light', 'Striplight', 'Scoop', 'Followspot', 'Moving light: spot', 'Moving light: wash', 'LED wash', 'LED strip or tape', 'Practical', 'Console', 'Dimmer or relay', 'Cable or adapter', 'Accessory'),
  light_source: choice('Light source', 'Tungsten halogen', 'LED', 'Discharge', 'Fluorescent', 'None'),
  lamp_type: text('Lamp', 'e.g., HPL 575/115, BTL'),
  beam_angle: choice('Lens / beam angle', '5°', '10°', '14°', '19°', '26°', '36°', '50°', '70°', '90°', 'Zoom 15–30°', 'Zoom 25–50°', '6" lens', '8" lens', 'VNSP', 'NSP', 'MFL', 'WFL'),
  power_connector: choice('Power connector', 'Edison', 'Stage pin (2P&G)', 'Twist-lock', 'powerCON', 'powerCON TRUE1', 'Hardwired'),
  color_frame_size: text('Color frame size', 'e.g., 6.25", 7.5", 10"'),
  pattern_size: choice('Gobo / pattern size', 'A', 'B', 'M', 'None'),
  dmx: text('DMX channels / mode', 'e.g., 6 ch, RGBA mode'),
  safety_cable: yesno('Safety cable'),

  // Sound
  sound_type: choice('Type of equipment', 'Microphone: wired', 'Microphone: wireless', 'Wireless receiver', 'Bodypack transmitter', 'Speaker: powered', 'Speaker: passive', 'Subwoofer', 'Amplifier', 'Mixer or console', 'Processor or effects', 'Playback device', 'Audio interface', 'DI box', 'Headphones', 'Intercom', 'Stand', 'Cable or adapter'),
  mic_element: choice('Microphone element', 'Dynamic', 'Condenser', 'Ribbon', 'Boundary (PZM / PCC)'),
  polar_pattern: choice('Pickup pattern', 'Cardioid', 'Supercardioid', 'Hypercardioid', 'Omnidirectional', 'Bidirectional', 'Shotgun', 'Switchable'),
  frequency_band: text('Wireless frequency band', 'e.g., H10 542–572 MHz'),
  impedance: choice('Impedance', '4 ohm', '8 ohm', '16 ohm', '70 V line'),
  channels: text('Channels / inputs', 'e.g., 16 in, 4 bus'),
  audio_connectors: text('Connectors', 'e.g., XLR, 1/4" TRS, Speakon'),
  cable_length: number('Cable length', 'ft'),

  // Costumes and accessories
  garment_type: choice('Type of garment', 'Dress or gown', 'Shirt or blouse', 'Pants', 'Skirt', 'Shorts', 'Suit', 'Jacket or blazer', 'Coat or cloak', 'Vest', 'Sweater', 'Jumpsuit', 'Uniform', 'Robe', 'Undergarment', 'Corset or bodice', 'Dancewear', 'Creature or mascot'),
  accessory_type: choice('Type of accessory', 'Hat', 'Shoes or boots', 'Gloves', 'Belt', 'Jewelry', 'Bag or purse', 'Eyewear', 'Scarf or shawl', 'Tie', 'Wig or hairpiece', 'Mask', 'Socks or hosiery', 'Watch'),
  cut: choice('Cut for', "Men's", "Women's", 'Unisex', "Children's"),
  measurements: { label: 'Measurements', type: 'measurements' },
  closure: choice('Closure', 'Zipper', 'Buttons', 'Hooks and eyes', 'Snaps', 'Velcro', 'Lacing', 'Pull-on'),
  quick_change: yesno('Rigged for quick change'),
  alterations: text('Alterations', 'e.g., Hem let down 2", 1" seam allowance left'),
  label_maker: text('Label or maker', 'e.g., Shop-built, Brooks Brothers'),

  // Props and furniture
  prop_type: choice('Type of prop', 'Hand prop', 'Set dressing', 'Costume prop', 'Food or consumable', 'Paper or document', 'Weapon', 'Book', 'Dishes or glassware', 'Electronics', 'Greenery or flowers', 'Musical instrument', 'Rehearsal prop'),
  prop_origin: choice('Real or made', 'Real item', 'Replica', 'Shop-built', 'Modified'),
  practical: yesno('Working (practical)'),
  weapon_safety: choice('Weapon safety', 'Not a weapon', 'Blunted blade', 'Foam or rubber', 'Non-firing replica', 'Blank-firing'),
  furniture_type: choice('Type of furniture', 'Chair', 'Armchair', 'Sofa or loveseat', 'Bench', 'Stool', 'Table', 'Side table', 'Desk', 'Bed', 'Cabinet or hutch', 'Dresser', 'Bookcase', 'Lamp', 'Rug', 'Outdoor'),
  upholstery: text('Upholstery', 'e.g., Green velvet, no fabric'),
  seat_height: number('Seat height', 'in'),
  pieces_in_set: number('Pieces in the set'),
  safe_to_stand: yesno('Reinforced to stand or dance on'),

  // Scenery and fabric
  scenery_type: choice('Type of scenery', 'Flat: soft cover', 'Flat: hard cover', 'Platform', 'Wagon', 'Stairs', 'Ramp', 'Door unit', 'Window unit', 'Column', 'Railing', 'Backdrop', 'Ground row', 'Set piece'),
  construction: text('Construction', 'e.g., 1×3 pine frame, lauan cover'),
  finish: text('Paint or finish', 'e.g., Brick texture one side'),
  joining_hardware: text('Joining or hanging hardware', 'e.g., Coffin locks, loose-pin hinges, D-rings'),
  leg_height: text('Leg height', 'e.g., 8", 16", 24"'),
  fabric_use: choice('What it is', 'Yardage', 'Main curtain', 'Leg', 'Border', 'Traveler', 'Cyclorama', 'Scrim', 'Painted drop', 'Skirt', 'Trim or ribbon'),
  fabric_type: choice('Fabric', 'Velour', 'Commando', 'Muslin', 'Sharkstooth scrim', 'Bobbinet', 'Canvas', 'Cotton', 'Silk', 'Wool', 'Linen', 'Satin', 'Chiffon', 'Spandex', 'Felt'),
  fiber_content: text('Fiber content', 'e.g., 100% cotton'),
  fabric_width: number('Bolt width', 'in'),
  yardage: number('Yards on hand', 'yd'),
  fabric_weight: number('Fabric weight', 'oz'),
  fullness: choice('Fullness', 'Flat', '50%', '75%', '100%'),
  top_finish: choice('Top finish', 'Webbing and grommets', 'Webbing and ties', 'Pipe pocket', 'Unfinished'),

  // Tools, rigging and other kits
  equipment_type: choice('Type of equipment', 'Power tool: stationary', 'Power tool: handheld', 'Hand tool', 'Ladder', 'Lift', 'Rigging hardware', 'Hoist or winch', 'Cart or dolly', 'Sewing or costume shop', 'Paint equipment', 'Effects (fog, haze)', 'Video or projection', 'Safety equipment'),
  rigging_type: choice('Type of rigging', 'Shackle', 'Wire rope sling', 'Round sling', 'Chain', 'Chain hoist', 'Hand winch', 'Pulley or block', 'Carabiner', 'Turnbuckle', 'Clamp', 'Fall arrest harness', 'Rope'),
  blade_or_bit: text('Blade, bit or consumable size', 'e.g., 10" blade, 5/8" arbor'),
  resolution: text('Resolution', 'e.g., 1920 × 1200'),
  brightness: number('Brightness', 'lumens'),
  lamp_hours: number('Lamp hours', 'hr'),
  throw_ratio: text('Lens or throw ratio', 'e.g., 1.2–1.9:1'),
  video_connectors: text('Video connections', 'e.g., HDMI, SDI, HDBaseT'),
  shade: text('Shade', 'e.g., Medium beige, 1B'),
  expiration_date: date('Expiration date'),
  hair_type: choice('Hair', 'Human', 'Synthetic', 'Yak or horse', 'Blend'),
  cap_type: choice('Cap', 'Hard front', 'Lace front', 'Full lace'),
  author: text('Author'),
  publisher: text('Publisher or licensing house', 'e.g., Concord, MTI'),
  edition: text('Edition or version'),
};

export const BUILT_IN_CATEGORIES = [
  { value: 'costume', label: 'Costume', fields: ['garment_type', 'cut', 'size', 'measurements', 'color', 'material', 'pattern', 'time_period', 'closure', 'quick_change', 'alterations', 'label_maker', 'care', 'last_cleaned'] },
  { value: 'prop', label: 'Prop', fields: ['prop_type', 'prop_origin', 'time_period', 'style', 'material', 'color', 'dimensions', 'practical', 'power_source', 'weapon_safety', 'fragile'] },
  { value: 'scenery', label: 'Scenery', fields: ['scenery_type', 'dimensions', 'leg_height', 'weight', 'construction', 'finish', 'joining_hardware', 'load_rating', 'time_period', 'flame_treatment', 'flame_treatment_date', 'built_for'] },
  { value: 'equipment', label: 'Equipment', fields: ['equipment_type', 'manufacturer', 'model_number', 'serial_number', 'power_source', 'voltage', 'load_rating', 'blade_or_bit', 'accessories', 'training_required', 'last_inspected', 'next_inspection'] },
  { value: 'fabric', label: 'Fabric', fields: ['fabric_use', 'fabric_type', 'fiber_content', 'color', 'pattern', 'dimensions', 'yardage', 'fabric_width', 'fabric_weight', 'fullness', 'top_finish', 'flame_treatment', 'flame_treatment_date', 'care'] },
  { value: 'accessory', label: 'Accessory', fields: ['accessory_type', 'cut', 'size', 'color', 'material', 'time_period', 'style', 'label_maker', 'care'] },
  { value: 'lighting', label: 'Lighting', fields: ['instrument_type', 'manufacturer', 'model_number', 'serial_number', 'light_source', 'wattage', 'lamp_type', 'beam_angle', 'power_connector', 'color_frame_size', 'pattern_size', 'dmx', 'accessories', 'safety_cable', 'last_inspected'] },
  { value: 'sound', label: 'Sound', fields: ['sound_type', 'manufacturer', 'model_number', 'serial_number', 'mic_element', 'polar_pattern', 'frequency_band', 'power_source', 'wattage', 'impedance', 'channels', 'audio_connectors', 'cable_length', 'accessories'] },
  { value: 'furniture', label: 'Furniture', fields: ['furniture_type', 'time_period', 'style', 'material', 'color', 'upholstery', 'dimensions', 'seat_height', 'weight', 'pieces_in_set', 'safe_to_stand'] },
];

// Suggestions for a new category, chosen by words in its name.
const KITS = [
  [/\b(rigging|fly|hoist|shackle|truss)/i, ['rigging_type', 'manufacturer', 'model_number', 'serial_number', 'load_rating', 'size', 'material', 'last_inspected', 'next_inspection', 'training_required']],
  [/\b(projector|projection|video|camera|screen|monitor)/i, ['manufacturer', 'model_number', 'serial_number', 'resolution', 'brightness', 'throw_ratio', 'lamp_hours', 'video_connectors', 'voltage', 'accessories']],
  [/\b(weapon|sword|gun|firearm|knife|knives|dagger|armou?r)/i, ['weapon_safety', 'prop_origin', 'time_period', 'material', 'dimensions', 'weight', 'training_required', 'last_inspected']],
  [/\b(wig|hair|beard|moustache|mustache)/i, ['hair_type', 'cap_type', 'color', 'style', 'size', 'time_period', 'label_maker', 'care', 'last_cleaned']],
  [/\b(make-?up|cosmetic|prosthetic)/i, ['manufacturer', 'shade', 'size', 'expiration_date']],
  [/\b(script|book|score|libretto|music)/i, ['author', 'publisher', 'edition']],
  [/\b(instrument|piano|guitar|drum)/i, ['manufacturer', 'model_number', 'serial_number', 'size', 'material', 'accessories']],
  [/\b(puppet|mask)/i, ['material', 'dimensions', 'weight', 'style', 'label_maker', 'built_for', 'fragile', 'care']],
  [/\b(fog|haze|effect|pyro)/i, ['manufacturer', 'model_number', 'serial_number', 'voltage', 'wattage', 'dmx', 'training_required', 'last_inspected']],
  [/\b(tool|ladder|saw|shop)/i, 'equipment'],
  [/\b(shoe|boot|footwear|hat|jewel|glove|belt|bag)/i, 'accessory'],
  [/\b(costume|cloth|dress|garment|uniform|suit)/i, 'costume'],
  [/\b(drape|curtain|soft ?good|fabric|textile|scrim|cyc)/i, 'fabric'],
  [/\b(light|led|lamp|dimmer|electric)/i, 'lighting'],
  [/\b(sound|audio|mic|speaker|intercom|headset)/i, 'sound'],
  [/\b(chair|table|furni|sofa|couch)/i, 'furniture'],
  [/\b(platform|flat|scen|drop|stair|wagon)/i, 'scenery'],
  [/\b(prop|dressing|decor|greenery|food|dish)/i, 'prop'],
];
const GENERAL_KIT = ['manufacturer', 'model_number', 'serial_number', 'color', 'material', 'size', 'dimensions', 'weight', 'time_period', 'accessories'];

/** The value items store for a category, e.g. "Stage Weapons" → "stage_weapons". */
export const categorySlug = (name) => String(name || '').trim().toLowerCase().replace(/\s+/g, '_');

const builtIn = (slug) => BUILT_IN_CATEGORIES.find((c) => c.value === slug);
const has = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
const isEmpty = (value) =>
  value === undefined || value === null || value === '' ||
  (typeof value === 'object' && Object.values(value).every((v) => v === undefined || v === null || v === ''));

export const libraryField = (key) => (has(FIELD_LIBRARY, key) ? { key, ...FIELD_LIBRARY[key] } : null);
const fromKeys = (keys) => keys.map(libraryField).filter(Boolean);

/** Ready-made details worth offering for a category with this name. */
export function suggestFields(name) {
  const match = KITS.find(([pattern]) => pattern.test(String(name || '').replace(/_/g, ' ')));
  if (!match) return fromKeys(GENERAL_KIT);
  return fromKeys(typeof match[1] === 'string' ? builtIn(match[1]).fields : match[1]);
}

/** A safe, unique key for a detail the person typed in. */
export function makeFieldKey(label, usedKeys = []) {
  let key = String(label || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  // Form libraries read a leading digit as a list position, and a few words are reserved.
  if (!key || /^\d/.test(key) || key in {} || key === 'prototype') key = `detail_${key || 'x'}`;
  // "measurements" holds a group of answers, so a typed-in detail may not reuse it.
  if (key === 'measurements') key = 'detail_measurements';
  const base = key;
  for (let n = 2; usedKeys.includes(key); n += 1) key = `${base}_${n}`;
  return key;
}

/** Tidy a list of details before it is saved on a category. */
export function cleanFields(fields) {
  return (fields || [])
    .filter((f) => f?.key && String(f.label || '').trim())
    .map((f) => ({
      key: f.key,
      label: f.label.trim(),
      type: f.type || 'text',
      ...(f.type === 'choice' ? { options: [...new Set((f.options || []).map((o) => o.trim()).filter(Boolean))] } : {}),
      ...(f.type === 'number' && f.unit?.trim() ? { unit: f.unit.trim() } : {}),
      ...(f.placeholder ? { placeholder: f.placeholder } : {}),
    }));
}

/** The details a category asks for. */
export function fieldsForCategory(slug, categoryRecords = []) {
  const record = categoryRecords.find((c) => categorySlug(c.name) === slug && Array.isArray(c.detail_fields));
  if (record) return record.detail_fields.filter((f) => f?.key && f?.label);
  return fromKeys(builtIn(slug)?.fields || []);
}

// The detail that says what kind of thing an item is. Its choices are the
// category's subcategories, so there is one list to pick from, not two.
const TYPE_KEYS = [
  'instrument_type', 'sound_type', 'garment_type', 'accessory_type', 'prop_type', 'furniture_type',
  'scenery_type', 'fabric_use', 'equipment_type', 'rigging_type',
];
const subcategoryKey = (slug) => `sub_${makeFieldKey(slug)}`;
const isTypeField = (field) => TYPE_KEYS.includes(field.key) || field.key.startsWith('sub_');

/** Subcategory records filed under a category. */
export const subcategoriesOf = (slug, subcategoryRecords = []) =>
  subcategoryRecords.filter((s) => s.name && s.is_active !== false && categorySlug(s.category_name) === slug);

/** The subcategory names a category comes with, before anyone adds more. */
export const readyMadeSubcategories = (slug, categoryRecords = []) =>
  fieldsForCategory(slug, categoryRecords).find(isTypeField)?.options || [];

/** A category's details with its added subcategories among the choices. */
function fieldsWithSubcategories(slug, categoryRecords, subcategoryRecords, item) {
  const fields = fieldsForCategory(slug, categoryRecords);
  const added = subcategoriesOf(slug, subcategoryRecords).map((s) => s.name);
  const typeField = fields.find(isTypeField);
  if (typeField) {
    return fields.map((f) => (f === typeField ? { ...f, options: [...new Set([...(f.options || []), ...added])] } : f));
  }
  const key = subcategoryKey(slug);
  if (!added.length && !item?.details?.[key]) return fields;
  return [{ key, label: 'Subcategory', type: 'choice', options: added }, ...fields];
}

/** The item's subcategory: the first "type of …" answer among its categories. */
export function subcategoryFrom(sections, item) {
  const field = sections.flatMap((s) => s.fields).find((f) => isTypeField(f) && item?.details?.[f.key]);
  return field ? item.details[field.key] : '';
}

/** Every category that can be picked: the built-in ones, then the added ones. */
export function listCategories(categoryRecords = []) {
  const added = categoryRecords
    .filter((c) => c.name && c.is_active !== false && !builtIn(categorySlug(c.name)))
    .map((c) => ({ value: categorySlug(c.name), label: c.name }));
  const seen = new Set();
  return [...BUILT_IN_CATEGORIES.map(({ value, label }) => ({ value, label })), ...added]
    .filter((c) => !seen.has(c.value) && seen.add(c.value));
}

export const categoryLabel = (slug, categoryRecords = []) =>
  listCategories(categoryRecords).find((c) => c.value === slug)?.label ||
  String(slug || '').replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());

export const itemCategories = (item) =>
  item?.categories?.length ? item.categories : [item?.category].filter(Boolean);

const CORE = new Set(CORE_KEYS);
/** Where a detail lives on the item, as a form field name. */
export const fieldPath = (key) => (CORE.has(key) ? key : `details.${key}`);
export const fieldValue = (item, key) => (CORE.has(key) ? item?.[key] : item?.details?.[key]);

/**
 * The details to show for an item, grouped by category. A detail two
 * categories share appears once. Anything already recorded that none of its
 * categories ask for goes in a last group, so changing a category never hides
 * or loses information.
 */
export function detailSections(item, categories, categoryRecords = [], subcategoryRecords = []) {
  const shown = new Set();
  const sections = (categories || []).map((slug) => ({
    slug,
    label: categoryLabel(slug, categoryRecords),
    fields: fieldsWithSubcategories(slug, categoryRecords, subcategoryRecords, item).filter((f) => !shown.has(f.key) && shown.add(f.key)),
  }));
  const extraKeys = [...CORE_KEYS, ...Object.keys(item?.details || {})]
    .filter((key) => !shown.has(key) && !isEmpty(fieldValue(item, key)));
  if (extraKeys.length) {
    const known = categoryRecords.flatMap((c) => c.detail_fields || []);
    sections.push({
      slug: '_other',
      label: 'Other recorded details',
      fields: extraKeys.map((key) =>
        known.find((f) => f.key === key) || libraryField(key) ||
        { key, type: 'text', label: key.startsWith('sub_') ? 'Subcategory' : key.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase()) }),
    });
  }
  return sections;
}

/** An answer as it should be read, e.g. 575 → "575 W". Empty answers give ''. */
export function formatDetail(field, value) {
  if (isEmpty(value)) return '';
  if (field.type === 'measurements' || typeof value === 'object') {
    const labels = Object.fromEntries(MEASUREMENTS);
    return Object.entries(value).filter(([, v]) => v).map(([k, v]) => `${labels[k] || k}: ${v}`).join(', ');
  }
  if (field.type === 'date') {
    const [y, m, d] = String(value).slice(0, 10).split('-').map(Number);
    const day = new Date(y, m - 1, d);
    return Number.isNaN(day.getTime()) ? String(value) : day.toLocaleDateString(undefined, { dateStyle: 'medium' });
  }
  return field.unit && field.type === 'number' ? `${value} ${field.unit}` : String(value);
}

/** Drop blank answers before saving. */
export const cleanDetails = (details) =>
  Object.fromEntries(Object.entries(details || {}).filter(([, v]) => !isEmpty(v)));

/** All of an item's answers as one string, for searching. */
export const detailsSearchText = (item) => Object.values(item?.details || {}).filter(Boolean).join(' ');
