import React, { useState } from 'react';
import { Controller } from 'react-hook-form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { MEASUREMENTS, fieldPath } from '@/lib/categoryFields';

const NONE = '__none';
const OTHER = '__other';

// A list to pick from that also takes an answer the list doesn't have.
function ChoiceInput({ id, label, options = [], value, onChange }) {
  const isListed = !value || options.includes(value);
  const [typing, setTyping] = useState(!isListed);
  const showInput = typing || !isListed;

  const pick = (next) => {
    setTyping(next === OTHER);
    onChange(next === NONE || next === OTHER ? '' : next);
  };

  return (
    <div className="space-y-2">
      <Select value={showInput ? OTHER : value || NONE} onValueChange={pick}>
        <SelectTrigger id={id} className="h-11 bg-base-100"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE}>Not set</SelectItem>
          {options.map((option) => <SelectItem key={option} value={option}>{option}</SelectItem>)}
          <SelectItem value={OTHER}>Other…</SelectItem>
        </SelectContent>
      </Select>
      {showInput && (
        <Input
          aria-label={`${label}: other`}
          placeholder="Type your own answer"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          className="bg-base-100"
        />
      )}
    </div>
  );
}

/** One category detail on the item form, as the right kind of control. */
export default function DetailField({ field, control, register }) {
  const path = fieldPath(field.key);
  const id = `detail-${field.key}`;
  const label = field.type === 'number' && field.unit ? `${field.label} (${field.unit})` : field.label;

  if (field.type === 'measurements') {
    return (
      <fieldset className="sm:col-span-2 lg:col-span-3 space-y-2">
        <legend className="text-sm font-medium">{label}</legend>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {MEASUREMENTS.map(([key, name]) => (
            <div key={key} className="space-y-1">
              <Label htmlFor={`${id}-${key}`} className="text-xs text-base-content/70">{name}</Label>
              <Input id={`${id}-${key}`} {...register(`${path}.${key}`)} placeholder="in" className="bg-base-100" />
            </div>
          ))}
        </div>
      </fieldset>
    );
  }

  const wide = field.type === 'long' ? 'sm:col-span-2 lg:col-span-3' : '';
  return (
    <div className={`space-y-2 ${wide}`}>
      <Label htmlFor={id}>{label}</Label>
      {field.type === 'choice' || field.type === 'yesno' ? (
        <Controller
          name={path}
          control={control}
          render={({ field: input }) => field.type === 'choice' ? (
            <ChoiceInput id={id} label={label} options={field.options} value={input.value} onChange={input.onChange} />
          ) : (
            <Select value={input.value || NONE} onValueChange={(v) => input.onChange(v === NONE ? '' : v)}>
              <SelectTrigger id={id} className="h-11 bg-base-100"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>Not set</SelectItem>
                <SelectItem value="Yes">Yes</SelectItem>
                <SelectItem value="No">No</SelectItem>
              </SelectContent>
            </Select>
          )}
        />
      ) : field.type === 'long' ? (
        <Textarea id={id} {...register(path)} rows={3} className="bg-base-100" />
      ) : (
        <Input
          id={id}
          type={field.type === 'number' || field.type === 'date' ? field.type : 'text'}
          step={field.type === 'number' ? 'any' : undefined}
          {...register(path)}
          placeholder={field.placeholder || ''}
          className="bg-base-100"
        />
      )}
    </div>
  );
}
