import React from 'react';
import { Columns3 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

/**
 * A button that opens a list of choices to switch on and off.
 * `options` are { key, label, group? }, `selected` a list of keys, and
 * `presets` the quick choices at the top: [text, keys].
 */
export function CheckPicker({ label, icon: Icon, options, selected, onChange, presets, note, allowNone = false }) {
  const groups = [...new Set(options.map((o) => o.group))];
  const on = options.filter((o) => selected.includes(o.key));
  const toggle = (key) => onChange(selected.includes(key) ? selected.filter((k) => k !== key) : [...selected, key]);
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline">
          {Icon && <Icon className="mr-2 h-4 w-4" />}
          {label} ({on.length} of {options.length})
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" collisionPadding={16} aria-label={label} className="w-80 max-w-[calc(100vw-2rem)] p-0">
        <div className="flex flex-wrap gap-1 border-b border-base-300 p-2">
          {presets.map(([text, keys]) => <Button key={text} size="sm" variant="ghost" onClick={() => onChange(keys)}>{text}</Button>)}
        </div>
        <div className="max-h-[min(24rem,55vh)] overflow-y-auto p-2">
          {groups.map((group) => (
            <div key={group || ''} role="group" aria-label={group || label} className="mb-2">
              {group && <p className="px-2 py-1 text-xs font-semibold text-base-content/70">{group}</p>}
              {options.filter((o) => o.group === group).map((option) => {
                const checked = selected.includes(option.key);
                return (
                  <label key={option.key} className="flex min-h-[40px] cursor-pointer items-center gap-3 rounded px-2 text-sm hover:bg-base-200">
                    <Checkbox checked={checked} disabled={!allowNone && checked && on.length === 1} onCheckedChange={() => toggle(option.key)} />
                    {option.label}
                  </label>
                );
              })}
            </div>
          ))}
          {note && <p className="px-2 pb-1 text-xs text-base-content/70">{note}</p>}
        </div>
      </PopoverContent>
    </Popover>
  );
}

/** Switches columns on and off. The last one stays on, so a list is never blank. */
export default function ColumnPicker({ columns, selected, onChange, defaults }) {
  return (
    <CheckPicker
      label="Columns"
      icon={Columns3}
      options={columns}
      selected={selected}
      onChange={onChange}
      presets={[['Show all', columns.map((c) => c.key)], ['Name only', ['name']], ['Reset', defaults]]}
      note="Other details are listed here once an item has them filled in."
    />
  );
}
