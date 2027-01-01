import React, { useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Download, Printer } from 'lucide-react';
import ColumnPicker, { CheckPicker } from '@/components/inventory/ColumnPicker';
import { useAppSettings } from '@/components/shared/AppSettingsContext';
import { useData } from '@/components/shared/DataManager';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { canGroupBy, compareBy, groupItems, itemColumns, primaryPhoto, savedColumns, toCsv } from '@/lib/itemColumns';

const NO_ITEMS = [];
const NONE = '_none';
const plural = (n) => `${n} ${n === 1 ? 'item' : 'items'}`;
const pieces = (items) => items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);

function Choice({ id, label, value, onChange, options, className = 'w-44' }) {
  return (
    <div className={`${className} space-y-1`}>
      <Label htmlFor={id}>{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id} className="bg-base-100"><SelectValue /></SelectTrigger>
        <SelectContent>{options.map(([key, text]) => <SelectItem key={key} value={key}>{text}</SelectItem>)}</SelectContent>
      </Select>
    </div>
  );
}

/** A list of items to print or save as a spreadsheet, with a choice of columns, groups and order. */
export default function PrintView() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const items = state?.items || NO_ITEMS;
  const { containers, categories } = useData();
  const { appSettings } = useAppSettings();

  // Only what at least one of these items has: an empty column would waste paper.
  const columns = useMemo(
    () => itemColumns(items, { containers, categories }).filter((c) => c.key === 'name' || items.some((i) => c.text(i))),
    [items, containers, categories]
  );
  // Starts with what the list on screen shows, plus the numbers that identify an
  // item; changes here are for this printout only.
  const [startColumns] = useState(() => [...new Set([...savedColumns(), 'serial_number', 'uid'])]);
  const [selected, setSelected] = useState(startColumns);
  const [title, setTitle] = useState('Inventory list');
  const [layout, setLayout] = useState('auto');
  const [paper, setPaper] = useState('auto');
  const [groupBy, setGroupBy] = useState(NONE);
  const [leftOut, setLeftOut] = useState([]);
  const [newPages, setNewPages] = useState(false);
  const [sortBy, setSortBy] = useState(NONE);
  const [direction, setDirection] = useState('asc');

  const groupColumn = columns.find((c) => c.key === groupBy);
  const sortColumn = columns.find((c) => c.key === sortBy);
  const allGroups = useMemo(() => {
    const sorted = sortColumn ? [...items].sort(compareBy(sortColumn, direction)) : items;
    return groupColumn ? groupItems(sorted, groupColumn) : [{ label: '', items: sorted }];
  }, [items, groupColumn, sortColumn, direction]);
  const groups = allGroups.filter((g) => !leftOut.includes(g.label));
  const count = new Set(groups.flatMap((g) => g.items)).size;

  const shown = columns.filter((c) => selected.includes(c.key));
  const asTable = layout === 'auto' ? shown.length <= 12 : layout === 'table';
  const orientation = paper === 'auto' ? (asTable && shown.length > 6 ? 'landscape' : 'portrait') : paper;
  const textSize = asTable && shown.length > 12 ? '7pt' : asTable && shown.length > 8 ? '8pt' : '10pt';
  const logo = appSettings.printLogoUrl || appSettings.logoUrl;

  const download = () => {
    const rows = groups.flatMap((g) => g.items.map((item) => [...(groupColumn ? [g.label] : []), ...shown.map((c) => c.text(item))]));
    const head = [...(groupColumn ? [`Group: ${groupColumn.label}`] : []), ...shown.map((c) => c.label)];
    const url = URL.createObjectURL(new Blob([toCsv([head, ...rows])], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${title.trim().replace(/[^\w -]+/g, '') || 'Inventory list'}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const cell = (column, item) =>
    column.key === 'image'
      ? column.text(item) && <img src={column.text(item)} alt="" className="h-12 w-12 object-cover" />
      : column.text(item);

  const groupTitle = (group) => `${group.label} (${plural(group.items.length)}${pieces(group.items) > group.items.length ? `, ${pieces(group.items)} pieces` : ''})`;
  const breakBefore = (index) => (newPages && index > 0 ? 'break-before-page' : '');

  return (
    <div className="h-full overflow-auto bg-white text-black print:h-auto print:overflow-visible">
      <style>{`@media print { @page { size: ${orientation}; margin: 0.4in; } .no-print { display: none !important; } }`}</style>

      <div className="no-print sticky left-0 border-b border-base-300 bg-base-100 p-4 text-base-content">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <Button variant="outline" onClick={() => navigate(-1)}><ArrowLeft className="mr-2 h-4 w-4" /> Back</Button>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={download} disabled={!count}><Download className="mr-2 h-4 w-4" /> Save spreadsheet</Button>
            <Button onClick={() => window.print()} disabled={!count}><Printer className="mr-2 h-4 w-4" /> Print</Button>
          </div>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <ColumnPicker columns={columns} selected={selected} onChange={setSelected} defaults={startColumns} />
          <div className="w-56 space-y-1">
            <Label htmlFor="print-title">Title</Label>
            <Input id="print-title" value={title} onChange={(e) => setTitle(e.target.value)} className="bg-base-100" />
          </div>
          <Choice id="print-layout" label="Layout" value={layout} onChange={setLayout} options={[['auto', 'Best fit'], ['table', 'Table'], ['blocks', 'One block per item']]} />
          <Choice id="print-paper" label="Paper" value={paper} onChange={setPaper} className="w-36" options={[['auto', 'Best fit'], ['portrait', 'Portrait'], ['landscape', 'Landscape']]} />
        </div>
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <Choice
            id="print-group"
            label="Group by"
            value={groupColumn ? groupBy : NONE}
            onChange={(key) => { setGroupBy(key); setLeftOut([]); }}
            options={[[NONE, 'No groups'], ...columns.filter(canGroupBy).map((c) => [c.key, c.label])]}
          />
          {groupColumn && (
            <>
              <CheckPicker
                label="Groups to print"
                options={allGroups.map((g) => ({ key: g.label, label: groupTitle(g) }))}
                selected={groups.map((g) => g.label)}
                onChange={(labels) => setLeftOut(allGroups.map((g) => g.label).filter((l) => !labels.includes(l)))}
                presets={[['All', allGroups.map((g) => g.label)], ['None', []]]}
                allowNone
              />
              <label className="flex min-h-[40px] cursor-pointer items-center gap-2 text-sm">
                <Checkbox checked={newPages} onCheckedChange={(on) => setNewPages(on === true)} />
                Start each group on a new page
              </label>
            </>
          )}
          <Choice id="print-sort" label="Sort by" value={sortColumn ? sortBy : NONE} onChange={setSortBy} options={[[NONE, 'Same as the list'], ...columns.filter((c) => c.key !== 'image').map((c) => [c.key, c.label])]} />
          {sortColumn && <Choice id="print-order" label="Order" value={direction} onChange={setDirection} options={[['asc', 'Lowest or A first'], ['desc', 'Highest or Z first']]} />}
        </div>
      </div>

      <div className="p-6 print:p-0" style={{ fontSize: textSize }}>
        <div className="mb-4 flex items-center gap-3">
          {logo && <img src={logo} alt="" className="h-10 max-w-[10rem] object-contain" />}
          <div>
            <h1 className="text-xl font-bold">{title}</h1>
            <p>{appSettings.appName}, {new Date().toLocaleDateString(undefined, { dateStyle: 'medium' })}, {plural(count)}</p>
          </div>
        </div>

        {items.length === 0 ? (
          <p>No items to print. Go back to Inventory List and choose some.</p>
        ) : count === 0 ? (
          <p>No groups chosen. Pick some under Groups to print.</p>
        ) : asTable ? (
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b-2 border-black align-bottom">
                {shown.map((c) => <th key={c.key} className="p-1 pr-2">{c.label}</th>)}
              </tr>
            </thead>
            {groups.map((group, index) => (
              <tbody key={group.label} className={breakBefore(index)}>
                {groupColumn && (
                  <tr className="break-inside-avoid break-after-avoid border-b border-black">
                    <th colSpan={shown.length} scope="rowgroup" className="p-1 pt-4 text-[1.2em]">{groupTitle(group)}</th>
                  </tr>
                )}
                {group.items.map((item) => (
                  <tr key={item.id} className="break-inside-avoid border-b border-gray-300 align-top">
                    {shown.map((c) => <td key={c.key} className={`p-1 pr-2 [overflow-wrap:anywhere] ${c.key === 'name' ? 'font-semibold' : ''}`}>{cell(c, item)}</td>)}
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        ) : (
          groups.map((group, index) => (
            <div key={group.label} className={breakBefore(index)}>
              {groupColumn && <h2 className="break-after-avoid border-b border-black pt-4 text-[1.2em] font-bold">{groupTitle(group)}</h2>}
              {group.items.map((item) => (
                <section key={item.id} className="flex break-inside-avoid gap-4 border-b border-gray-300 py-3">
                  {shown.some((c) => c.key === 'image') && primaryPhoto(item) && <img src={primaryPhoto(item).url} alt="" className="h-12 w-12 object-cover" />}
                  <div className="min-w-0 flex-1">
                    <h3 className="mb-1 font-bold">{item.name}</h3>
                    <dl className="grid grid-cols-2 gap-x-6 gap-y-0.5 sm:grid-cols-3 print:grid-cols-3">
                      {shown.filter((c) => !['image', 'name'].includes(c.key) && c.text(item)).map((c) => (
                        <div key={c.key} className="[overflow-wrap:anywhere]">
                          <dt className="inline font-semibold">{c.label}: </dt>
                          <dd className="inline">{c.text(item)}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                </section>
              ))}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
