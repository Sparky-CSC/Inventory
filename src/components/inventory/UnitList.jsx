import React from 'react';
import { Link } from 'react-router-dom';
import { Package } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { createPageUrl } from '@/utils';

const words = (value) => String(value || '').replace(/_/g, ' ');

/** The other units of the same equipment, each linking to its own page. */
export default function UnitList({ item, units }) {
  const available = units.filter((unit) => unit.status === 'available').length;
  return (
    <Card className="mt-6 bg-base-200/50 border-base-300">
      <CardHeader className="pb-3">
        <CardTitle>Units ({units.length})</CardTitle>
        <p className="text-sm text-base-content/70">{available} available</p>
      </CardHeader>
      <CardContent>
        <ul className="max-h-96 divide-y divide-base-300 overflow-y-auto">
          {units.map((unit) => {
            const photo = unit.photos?.find((p) => p.is_primary) || unit.photos?.[0];
            const isThis = unit.id === item.id;
            return (
              <li key={unit.id}>
                <Link
                  to={createPageUrl(`ItemDetails?id=${unit.id}`)}
                  state={{ item: unit }}
                  aria-current={isThis ? 'page' : undefined}
                  className={`flex min-h-[44px] items-center gap-3 rounded px-2 py-2 hover:bg-base-200 ${isThis ? 'bg-primary/10' : ''}`}
                >
                  <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center overflow-hidden rounded bg-base-300">
                    {photo ? <img src={photo.url} alt="" className="h-full w-full object-cover" /> : <Package className="h-5 w-5 text-base-content/40" aria-hidden="true" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block break-words font-medium">{unit.name}{isThis && <span className="font-normal text-base-content/70"> (this one)</span>}</span>
                    <span className="block break-words text-sm text-base-content/70">
                      {[unit.serial_number ? `Serial ${unit.serial_number}` : 'No serial number', unit.location].filter(Boolean).join(', ')}
                    </span>
                  </span>
                  <span className="flex-shrink-0 text-right text-sm capitalize">
                    <span className="block">{words(unit.status)}</span>
                    <span className="block text-base-content/70">{words(unit.condition)}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
