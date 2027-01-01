import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import {
  List, Printer, Search, SortAsc, SortDesc, Package, Edit, Eye, Copy
} from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { createPageUrl } from '@/utils';
import { useAppSettings } from '../components/shared/AppSettingsContext';
import ColumnPicker from '../components/inventory/ColumnPicker';
import BackButton from '../components/shared/BackButton';
import { useData } from '../components/shared/DataManager';
import { categoryLabel, itemCategories, listCategories } from '@/lib/categoryFields';
import { DEFAULT_COLUMNS, compareBy, itemColumns, primaryPhoto, saveColumns, savedColumns } from '@/lib/itemColumns';
import { copyOfItem } from '@/lib/units';

const statusOptions = [
  'all', 'available', 'in_use', 'rented', 'maintenance', 'retired'
];

const conditionOptions = [
  'all', 'excellent', 'good', 'fair', 'poor', 'needs_repair'
];

// Columns that wrap instead of stretching the table.
const LONG_TEXT = ['categories', 'description', 'notes', 'parts', 'variants', 'productions', 'measurements'];

export default function InventoryList() {
  const navigate = useNavigate();
  const { appSettings } = useAppSettings();
  const { items, containers, categories: categoryRecords, isLoading, error } = useData();
  const categoryOptions = [{ value: 'all', label: 'All' }, ...listCategories(categoryRecords)];

  const [filteredItems, setFilteredItems] = useState([]);
  const [selectedItems, setSelectedItems] = useState(new Set());

  const [filters, setFilters] = useState({
    search: '',
    category: 'all',
    status: 'all',
    condition: 'all'
  });

  // Local state for search input to enable debouncing
  const [localSearchQuery, setLocalSearchQuery] = useState(filters.search || '');

  const [sortConfig, setSortConfig] = useState({
    field: 'name',
    direction: 'asc'
  });

  // Which columns show, remembered on this device.
  const [selectedColumns, setSelectedColumns] = useState(savedColumns);
  const chooseColumns = (keys) => {
    setSelectedColumns(keys);
    saveColumns(keys);
  };
  const columns = useMemo(
    () => [
      ...itemColumns(items, { containers, categories: categoryRecords }),
      { key: 'actions', label: 'Actions (view, edit, copy)', group: 'Buttons' },
    ],
    [items, containers, categoryRecords]
  );
  const shownColumns = columns.filter((c) => c.key !== 'actions' && selectedColumns.includes(c.key));
  const showActions = selectedColumns.includes('actions');

  useEffect(() => {
    applyFiltersAndSort();
  }, [items, filters, sortConfig, columns]);

  // Debounce the search query
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (localSearchQuery !== filters.search) {
        setFilters(prev => ({ ...prev, search: localSearchQuery }));
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [localSearchQuery, filters.search]);

  // Update local search when filters change
  useEffect(() => {
    setLocalSearchQuery(filters.search || '');
  }, [filters.search]);

  const applyFiltersAndSort = () => {
    // Start with ALL items
    let processedItems = [...(items || [])];
    
    console.log('Processing items:', processedItems.length);

    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      processedItems = processedItems.filter(item =>
        (item.name?.toLowerCase().includes(searchLower)) ||
        (item.description?.toLowerCase().includes(searchLower)) ||
        (item.uid?.toLowerCase().includes(searchLower)) ||
        (item.serial_number?.toLowerCase().includes(searchLower))
      );
    }

    if (filters.category !== 'all') {
      processedItems = processedItems.filter(item => {
        const itemCategories = item.categories && Array.isArray(item.categories) 
          ? item.categories 
          : (item.category ? [item.category] : []);
        return itemCategories.includes(filters.category);
      });
    }

    if (filters.status !== 'all') {
      processedItems = processedItems.filter(item => item.status === filters.status);
    }

    if (filters.condition !== 'all') {
      processedItems = processedItems.filter(item => item.condition === filters.condition);
    }

    const sortColumn = columns.find((c) => c.key === sortConfig.field);
    if (sortColumn) processedItems.sort(compareBy(sortColumn, sortConfig.direction));

    console.log('Filtered items:', processedItems.length);
    setFilteredItems(processedItems);
  };
  
  const handleSort = (field) => {
    setSortConfig(prev => ({
      field,
      direction: prev.field === field && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };
  
  const handleSelectItem = (itemId) => {
    setSelectedItems(prev => {
      const newSet = new Set(prev);
      if (newSet.has(itemId)) {
        newSet.delete(itemId);
      } else {
        newSet.add(itemId);
      }
      return newSet;
    });
  };

  const handleSelectAll = () => {
    if (selectedItems.size === filteredItems.length) {
      setSelectedItems(new Set());
    } else {
      setSelectedItems(new Set(filteredItems.map(item => item.id)));
    }
  };

  // Prints the ticked items, or the whole list when none are ticked.
  const ticked = filteredItems.filter((item) => selectedItems.has(item.id));
  const toPrint = ticked.length ? ticked : filteredItems;
  const handlePrint = () => navigate(createPageUrl('PrintView'), { state: { items: toPrint } });

  const handleDeleteItem = async (itemId) => {
    try {
      const { InventoryItem } = await import('@/entities/InventoryItem');
      await InventoryItem.delete(itemId);
      // The shared item list refreshes itself after a change (see DataManager).
    } catch (error) {
      console.error("Error deleting item:", error);
    }
  };

  const renderCell = (column, item) => {
    const text = column.text(item);
    switch (column.key) {
      case 'image':
        return primaryPhoto(item) ? (
          <img src={primaryPhoto(item).url} alt={item.name} className="h-12 w-12 rounded-md object-cover" />
        ) : (
          <div className="h-12 w-12 rounded-md bg-base-300 flex items-center justify-center">
            <Package className="h-6 w-6 text-base-content/30" />
          </div>
        );
      case 'name':
        return (
          <span className="font-medium text-base-content">
            {item.name}
            {item.serial_number && !selectedColumns.includes('serial_number') && (
              <span className="block text-xs font-normal text-base-content/70">Serial {item.serial_number}</span>
            )}
          </span>
        );
      case 'categories':
        return (
          <div className="flex flex-wrap gap-1">
            {itemCategories(item).map((slug) => <Badge key={slug} variant="secondary" className="text-xs">{categoryLabel(slug, categoryRecords)}</Badge>)}
          </div>
        );
      case 'status':
      case 'condition':
        return text && <Badge variant="outline">{text}</Badge>;
      case 'uid':
        return text && <code className="text-xs bg-base-300 p-1 rounded">{text}</code>;
      default:
        return text;
    }
  };

  if (error) {
    return (
      <div className="min-h-screen bg-base-100 p-4 sm:p-6 lg:p-8">
        <div className="max-w-7xl mx-auto">
          <BackButton className="mb-4" />
          <div className="bg-error/10 border border-error/20 rounded-lg p-6 text-center">
            <h3 className="text-lg font-semibold text-error-ink mb-2">Unable to Load Data</h3>
            <p className="text-error-ink/80 mb-4">{error}</p>
            <Button onClick={() => window.location.reload()}>
              Retry
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-base-100 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <BackButton className="mb-4" />
        {/* Header */}
        <div className="mb-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl lg:text-4xl font-bold text-base-content mb-2 flex items-center gap-3">
              <List className="w-8 h-8 text-primary" />
              Inventory List
            </h1>
            <p className="text-base lg:text-lg text-primary font-medium">
              Complete list of all {items.length} inventory items
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <ColumnPicker columns={columns} selected={selectedColumns} onChange={chooseColumns} defaults={DEFAULT_COLUMNS} />
            <Button onClick={handlePrint} disabled={toPrint.length === 0}>
              <Printer className="w-4 h-4 mr-2" />
              {ticked.length ? `Print Selected (${ticked.length})` : `Print List (${toPrint.length})`}
            </Button>
          </div>
        </div>

        {/* Filters */}
        <div className="mb-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4 bg-base-200/50 rounded-lg border border-base-300">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-base-content/70" />
            <Input aria-label="Search items"
              placeholder="Search items..."
              value={localSearchQuery}
              onChange={(e) => setLocalSearchQuery(e.target.value)}
              className="pl-10 bg-base-100"
            />
          </div>
          <Select value={filters.category} onValueChange={(value) => handleFilterChange('category', value)}>
            <SelectTrigger aria-label="Category" className="bg-base-100"><SelectValue /></SelectTrigger>
            <SelectContent>
              {categoryOptions.map(opt => <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={filters.status} onValueChange={(value) => handleFilterChange('status', value)}>
            <SelectTrigger aria-label="Status" className="bg-base-100"><SelectValue /></SelectTrigger>
            <SelectContent>
              {statusOptions.map(opt => <SelectItem key={opt} value={opt} className="capitalize">{opt}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={filters.condition} onValueChange={(value) => handleFilterChange('condition', value)}>
            <SelectTrigger aria-label="Condition" className="bg-base-100"><SelectValue /></SelectTrigger>
            <SelectContent>
              {conditionOptions.map(opt => <SelectItem key={opt} value={opt} className="capitalize">{opt.replace('_', ' ')}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        {/* Results Summary */}
        <div className="mb-4 text-sm text-base-content/70">
          Showing {filteredItems.length} of {items.length} items
        </div>

        {/* Table with full scrolling */}
        <div className="w-full overflow-auto bg-base-200/50 rounded-lg border border-base-300" style={{ maxHeight: '70vh' }}>
          <table className="w-full divide-y divide-base-300" style={{ minWidth: `${Math.min(shownColumns.length * 130, 1200)}px` }}>
            <thead className="bg-base-200 sticky top-0 z-10">
              <tr>
                <th scope="col" className="p-4 sticky left-0 bg-base-200 z-20">
                  <Checkbox aria-label="Select all items"
                    checked={
                      selectedItems.size > 0 && selectedItems.size === filteredItems.length
                        ? true
                        : selectedItems.size > 0
                          ? 'indeterminate'
                          : false
                    }
                    onCheckedChange={handleSelectAll}
                  />
                </th>
                {shownColumns.map((column) => (
                  <th
                    key={column.key}
                    scope="col"
                    aria-sort={sortConfig.field === column.key ? (sortConfig.direction === 'asc' ? 'ascending' : 'descending') : undefined}
                    className="px-6 py-3 text-left text-xs font-medium text-base-content/80 uppercase tracking-wider bg-base-200"
                  >
                    {column.key === 'image' ? column.label : (
                      <button type="button" onClick={() => handleSort(column.key)} className="flex items-center gap-2 uppercase tracking-wider">
                        {column.label}
                        {sortConfig.field === column.key && (sortConfig.direction === 'asc' ? <SortAsc className="w-4 h-4" /> : <SortDesc className="w-4 h-4" />)}
                      </button>
                    )}
                  </th>
                ))}
                {showActions && <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-base-content/80 uppercase tracking-wider bg-base-200">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-base-300">
              {isLoading ? (
                Array(20).fill(0).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={shownColumns.length + 2} className="p-4">
                      <Skeleton className="h-12 w-full" />
                    </td>
                  </tr>
                ))
              ) : filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={shownColumns.length + 2} className="p-8 text-center text-base-content/70">
                    No items found matching your filters
                  </td>
                </tr>
              ) : (
                filteredItems.map(item => {
                  return (
                    <tr 
                      key={item.id} 
                      className="hover:bg-base-200 transition-colors cursor-pointer"
                      onClick={() => {
                        window.scrollTo(0, 0);
                        navigate(createPageUrl(`ItemDetails?id=${item.id}`), { state: { item } });
                      }}
                    >
                      <td className="p-4 sticky left-0 bg-inherit" onClick={(e) => e.stopPropagation()}>
                        <Checkbox aria-label={`Select ${item.name}`} checked={selectedItems.has(item.id)} onCheckedChange={() => handleSelectItem(item.id)} />
                      </td>
                      {shownColumns.map((column) => (
                        <td key={column.key} className={`px-6 py-4 ${LONG_TEXT.includes(column.key) ? 'min-w-[16rem] max-w-md break-words' : 'whitespace-nowrap'}`}>
                          {renderCell(column, item)}
                        </td>
                      ))}
                      {showActions && (
                        <td className="px-6 py-4 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center gap-2">
                            <Button aria-label={`View ${item.name}`} variant="ghost" size="icon" onClick={() => navigate(createPageUrl('ItemDetails?id=' + item.id), { state: { item } })}>
                              <Eye className="w-4 h-4" />
                            </Button>
                            <Button aria-label={`Edit ${item.name}`} variant="ghost" size="icon" onClick={() => navigate(createPageUrl('AddItem?edit=' + item.id), { state: { editItem: item } })}>
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button aria-label={`Copy ${item.name}`} title="Copy" variant="ghost" size="icon" onClick={() => navigate(createPageUrl('AddItem'), { state: { copyItem: copyOfItem(item), copiedFrom: item.name } })}>
                              <Copy className="w-4 h-4" />
                            </Button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}