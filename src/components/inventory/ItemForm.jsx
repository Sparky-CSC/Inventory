import React, { useState, useEffect, useMemo } from "react";
import { useForm, Controller, useFieldArray } from 'react-hook-form';
import { Container } from "@/entities/Container";
import { Location } from "@/entities/Location";
import { Category } from "@/entities/Category";
import { Subcategory } from "@/entities/Subcategory";
import { UploadFile } from "@/integrations/Core";
import { generateItemUid } from "@/lib/itemCodes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";


import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Plus, AlertCircle, Info,
  Upload, Image, Trash2, ChevronsUpDown,
  Shirt, Drama, Hammer, Lightbulb, Package, Star, Fingerprint, Scan, Armchair, Loader2
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import QRCodeGenerator from '../shared/QRCodeGenerator';
import BarcodeScanner from './BarcodeScanner';
import ItemQRScanner from './ItemQRScanner';
import { getAppUrl } from '@/utils';
import DetailField from './DetailField';
import CategoryDialog from './CategoryDialog';
import UnitRows from './UnitRows';
import { MAX_UNITS, emptyUnit } from '@/lib/units';
import { TIME_PERIODS, categorySlug, cleanDetails, detailSections, listCategories, subcategoryFrom } from '@/lib/categoryFields';

const categoryIcons = {
  costume: Shirt, prop: Drama, scenery: Package, equipment: Hammer, fabric: Shirt,
  accessory: Star, lighting: Lightbulb, sound: Package, furniture: Armchair,
};

const conditionOptions = [
  { value: "excellent", label: "Excellent", color: "text-green-600" },
  { value: "good", label: "Good", color: "text-green-600" },
  { value: "fair", label: "Fair", color: "text-yellow-600" },
  { value: "poor", label: "Poor", color: "text-orange-600" },
  { value: "needs_repair", label: "Needs Repair", color: "text-red-600" }
];

const statusOptions = [
  { value: "available", label: "Available" },
  { value: "in_use", label: "In Use" },
  { value: "rented", label: "Rented" },
  { value: "maintenance", label: "Maintenance" },
  { value: "retired", label: "Retired" }
];

const emptyFormState = {
  name: "", description: "", categories: [], subcategory: "", condition: "good",
  size: "", measurements: { chest: "", waist: "", hips: "", inseam: "", sleeve: "", neck: "", shoulder: "", length: "" }, details: {},
  dimensions: "", color: "", material: "", time_period: "", style: "", model_number: "", serial_number: "",
  uid: "", qr_code: "",
  parts: [], production_history: [], location: "", container_id: "", value: "", rental_rate: "",
  notes: "", status: "available", acquisition_date: "", last_cleaned: "",
  quantity: 1,
  variants: [],
};

// New UIDs use the shared generator (random, no look-alike letters).
const generateUID = (category = 'GEN') => generateItemUid(category);

export default function ItemForm({ item: initialData, onSubmit, onCancel }) {
  const [containers, setContainers] = useState([]);
  const [locations, setLocations] = useState([]);
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [photos, setPhotos] = useState(initialData?.photos || []);
  const [uploadingPhotos, setUploadingPhotos] = useState([]);
  const [currentRental, setCurrentRental] = useState(initialData?.current_rental || null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [categoryPickerOpen, setCategoryPickerOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('basic');
  const [showBarcodeScanner, setShowBarcodeScanner] = useState(false);
  const [showQRScanner, setShowQRScanner] = useState(false);

  const [showAddLocationDialog, setShowAddLocationDialog] = useState(false);
  const [showAddContainerDialog, setShowAddContainerDialog] = useState(false);
  const [showAddCategoryDialog, setShowAddCategoryDialog] = useState(false);
  const [showAddSubcategoryDialog, setShowAddSubcategoryDialog] = useState(false);
  const [newLocationData, setNewLocationData] = useState({ name: '', location_type: 'room', parent_location_id: '' });
  const [newContainerData, setNewContainerData] = useState({ name: '', container_type: 'box', location: '' });
  const [newSubcategoryData, setNewSubcategoryData] = useState({ name: '', description: '', category_name: '' });
  const [isSavingSubEntity, setIsSavingSubEntity] = useState(false);

  const isEditing = !!initialData?.id;

  // Several of a new item: one record each, or one record with a quantity.
  // Until the person chooses, things with serial numbers get a record each.
  const [separateChoice, setSeparateChoice] = useState(null);
  const [units, setUnits] = useState([]);

  const { register, handleSubmit, control, watch, setValue, getValues, formState: { errors, isSubmitting, isDirty } } = useForm({
    defaultValues: useMemo(() => ({
      ...emptyFormState,
      ...(initialData || {}),
      measurements: { ...emptyFormState.measurements, ...(initialData?.measurements || {}) },
      details: initialData?.details || {},
      categories: initialData?.categories || [],
      parts: initialData?.parts || [],
      value: initialData?.value?.toString() || "",
      rental_rate: initialData?.rental_rate?.toString() || "",
      container_id: initialData?.container_id || "",
      quantity: initialData?.quantity || 1,
      uid: initialData?.uid || generateUID(initialData?.categories?.[0] || initialData?.category || 'GEN'),
      production_history: initialData?.production_history || [],
      variants: initialData?.variants || [],
    }), [initialData])
  });

  const { fields: productionFields, append: appendProduction, remove: removeProduction } = useFieldArray({ control, name: 'production_history' });
  const { fields: partFields, append: appendPart, remove: removePart } = useFieldArray({ control, name: 'parts' });
  const { fields: variantFields, append: appendVariant, remove: removeVariant } = useFieldArray({ control, name: 'variants' });

  const watchedCategories = watch('categories');
  const watchedUID = watch('uid');
  const watchedQRCode = watch('qr_code');
  const watchedQuantity = watch('quantity');
  const watchedVariants = watch('variants');

  const fileInputRef = React.useRef(null);

  useEffect(() => {
    loadSupportData();
    if (initialData) {
      setValue('uid', initialData.uid || generateUID(initialData.categories?.[0] || 'GEN'));
      setValue('qr_code', initialData.qr_code);
    }
  }, [initialData, setValue]);

  const loadSupportData = async () => {
    try {
      const [containersData, locationsData, categoriesData, subcategoriesData] = await Promise.all([
        Container.list(),
        Location.list(),
        Category.list(),
        Subcategory.list()
      ]);
      setContainers(containersData);
      setLocations(locationsData);
      setCategories(categoriesData);
      setSubcategories(subcategoriesData);
    } catch (error) {
      console.error('Error loading support data:', error);
    }
  };

  const handleSaveNewLocation = async (e) => {
    e.preventDefault();
    setIsSavingSubEntity(true);
    try {
      await Location.create({
        ...newLocationData,
        parent_location_id: newLocationData.parent_location_id || null
      });
      await loadSupportData();
      setShowAddLocationDialog(false);
      setNewLocationData({ name: '', location_type: 'room', parent_location_id: '' });
    } catch (err) {
      console.error("Failed to create location", err);
      setError(`Failed to create location: ${err.message || 'Unknown error'}`);
    } finally {
      setIsSavingSubEntity(false);
    }
  };

  const handleSaveNewContainer = async (e) => {
    e.preventDefault();
    setIsSavingSubEntity(true);
    try {
      await Container.create(newContainerData);
      await loadSupportData();
      setShowAddContainerDialog(false);
      setNewContainerData({ name: '', container_type: 'box', location: '' });
    } catch (err) {
      console.error("Failed to create container", err);
      setError(`Failed to create container: ${err.message || 'Unknown error'}`);
    } finally {
      setIsSavingSubEntity(false);
    }
  };

  // A category added from this form is picked for the item straight away.
  const handleCategoryAdded = async (record) => {
    await loadSupportData();
    const slug = categorySlug(record.name);
    const current = getValues('categories') || [];
    if (!current.includes(slug)) {
      setValue('categories', [...current, slug], { shouldDirty: true, shouldValidate: true });
    }
  };

  const handleSaveNewSubcategory = async (e) => {
    e.preventDefault();
    setIsSavingSubEntity(true);
    try {
      await Subcategory.create(newSubcategoryData);
      await loadSupportData();
      setShowAddSubcategoryDialog(false);
      setNewSubcategoryData({ name: '', description: '', category_name: '' });
    } catch (err) {
      console.error("Failed to create subcategory", err);
      setError(`Failed to create subcategory: ${err.message || 'Unknown error'}`);
    } finally {
      setIsSavingSubEntity(false);
    }
  };

  const handleBarcodeData = (extractedData) => {
    // The scanned code itself becomes the item's QR / barcode value …
    if (extractedData.scanned_code) {
      setValue('qr_code', extractedData.scanned_code);
    }
    // … and anything else that was found fills the matching fields.
    ['name', 'description', 'subcategory', 'material', 'dimensions', 'time_period', 'style', 'model_number', 'serial_number']
      .forEach((key) => {
        if (extractedData[key]) {
          setValue(key, extractedData[key], { shouldDirty: true });
        }
      });
    ['color', 'size'].forEach((key) => {
      if (extractedData[key]) setValue(key, extractedData[key], { shouldDirty: true });
    });
    if (extractedData.manufacturer) {
      setValue('details.manufacturer', extractedData.manufacturer, { shouldDirty: true });
    }
    if (extractedData.category) {
      setValue('categories', [extractedData.category], { shouldDirty: true });
    }
    setShowBarcodeScanner(false);
  };

  const handleQRCodeAssigned = (qrData) => {
    setValue('qr_code', qrData);
    setShowQRScanner(false);
  };

  const handlePhotoUpload = async (e) => {
    const files = Array.from(e.target.files);
    setUploadingPhotos(files.map(f => f.name));

    try {
      for (const file of files) {
        const { file_url } = await UploadFile({ file });
        const newPhoto = {
          url: file_url,
          caption: "",
          is_primary: photos.length === 0,
          upload_date: new Date().toISOString().split('T')[0]
        };
        setPhotos(prev => [...prev, newPhoto]);
      }
    } catch (error) {
      setError("Failed to upload photos");
    } finally {
      setUploadingPhotos([]);
      e.target.value = '';
    }
  };

  const handlePhotoUpdate = (index, field, value) => {
    setPhotos(prev => prev.map((photo, i) =>
      i === index ? { ...photo, [field]: value } : photo
    ));
  };

  const handlePhotoDelete = (index) => {
    setPhotos(prev => prev.filter((_, i) => i !== index));
  };

  const handleSetPrimaryPhoto = (index) => {
    setPhotos(prev => prev.map((photo, i) => ({
      ...photo,
      is_primary: i === index
    })));
  };

  const submitHandler = async (data) => {
    setIsSaving(true);
    setError("");

    try {
      const totalQuantity = data.variants.length > 0
        ? data.variants.reduce((sum, v) => sum + (Number(v.quantity) || 0), 0)
        : Number(data.quantity) || 1;

      let finalUID = data.uid;
      if (!finalUID) {
        const primaryCategory = data.categories?.[0] || 'GEN';
        finalUID = generateUID(primaryCategory);
      }

      const itemData = {
        ...data,
        details: cleanDetails(data.details),
        subcategory: subcategoryFrom(sections, data) || data.subcategory || "",
        uid: finalUID,
        value: data.value ? parseFloat(data.value) : null,
        rental_rate: data.rental_rate ? parseFloat(data.rental_rate) : null,
        photos,
        current_rental: currentRental,
        quantity: totalQuantity,
      };

      await onSubmit(itemData, tracksUnits ? unitRows.map((unit, i) => (i === 0 && !unit.serial_number ? { ...unit, serial_number: data.serial_number || '' } : unit)) : undefined);

    } catch (error) {
      setError(`Failed to save item. ${error.message}`);
      console.error('Error saving item:', error);
    }
    setIsSaving(false);
  };

  const allCategoryOptions = useMemo(
    () => listCategories(categories).map((c) => ({ ...c, icon: categoryIcons[c.value] || Package })),
    [categories]
  );

  // Worked out when the categories change, not on every keystroke, so a field
  // never disappears while someone is clearing it to type something else.
  const categoryKey = (watchedCategories || []).join('|');
  const sections = useMemo(
    () => detailSections(getValues(), categoryKey ? categoryKey.split('|') : [], categories, subcategories),
    [categoryKey, categories, subcategories, getValues]
  );
  const newCount = isEditing || watchedVariants?.length ? 1 : Math.floor(Number(watchedQuantity)) || 1;
  const separate = separateChoice ?? sections.some((section) => section.fields.some((f) => f.key === 'serial_number'));
  const tracksUnits = newCount > 1 && newCount <= MAX_UNITS && separate;
  const unitRows = tracksUnits ? Array.from({ length: newCount }, (_, i) => units[i] || emptyUnit()) : [];

  const asksTimePeriod = sections.some((section) => section.fields.some((f) => f.key === 'time_period'));

  // An item's QR code is its own code if one was assigned, otherwise a link to its page.
  const itemUrl = watchedQRCode
    || (initialData?.id
      ? getAppUrl(`ItemDetails?id=${initialData.id}${watchedUID ? `&uid=${watchedUID}` : ''}`)
      : '');

  return (
    <div className="bg-base-100 rounded-xl shadow-lg border border-base-300">
      <div className="p-6">
        <div className="max-w-4xl mx-auto">
          <div className="mb-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h1 className="text-3xl font-bold text-base-content mb-2">
                {isEditing ? 'Edit Item' : 'Add Item'}
              </h1>
              <p className="text-base-content/70 font-medium">
                {isEditing ? 'Update the details of this piece.' : 'Add a new piece to your collection.'}
              </p>
            </div>

            {!isEditing && (
              <Dialog open={showBarcodeScanner} onOpenChange={setShowBarcodeScanner}>
                <DialogTrigger asChild>
                  <Button variant="outline">
                    <Scan className="w-4 h-4 mr-2" />
                    Scan Barcode
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Barcode Scanner</DialogTitle>
                  </DialogHeader>
                  <BarcodeScanner
                    onDataExtracted={handleBarcodeData}
                    onClose={() => setShowBarcodeScanner(false)}
                  />
                </DialogContent>
              </Dialog>
            )}

            {isEditing && (
              <QRCodeGenerator
                data={itemUrl}
                title={`UID: ${watchedUID || 'N/A'}`}
                size={150}
              />
            )}
          </div>

          {error && (
            <Alert variant="destructive" className="mb-6">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleSubmit(submitHandler)} className="space-y-6">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <div className="w-full overflow-x-auto pb-2">
                <TabsList className="inline-flex h-auto min-w-max w-full justify-start gap-1 bg-base-200 p-1 rounded-lg">
                  <TabsTrigger value="basic" className="whitespace-nowrap px-3 py-2 text-sm font-medium">
                    Basic
                  </TabsTrigger>
                  <TabsTrigger value="identification" className="whitespace-nowrap px-3 py-2 text-sm font-medium">
                    ID
                  </TabsTrigger>
                  <TabsTrigger value="details" className="whitespace-nowrap px-3 py-2 text-sm font-medium">
                    Details
                  </TabsTrigger>
                  <TabsTrigger value="media" className="whitespace-nowrap px-3 py-2 text-sm font-medium">
                    Media
                  </TabsTrigger>
                  <TabsTrigger value="variants" className="whitespace-nowrap px-3 py-2 text-sm font-medium">
                    Variants
                  </TabsTrigger>
                  <TabsTrigger value="parts" className="whitespace-nowrap px-3 py-2 text-sm font-medium">
                    Parts
                  </TabsTrigger>
                  <TabsTrigger value="location_storage" className="whitespace-nowrap px-3 py-2 text-sm font-medium">
                    Location
                  </TabsTrigger>
                  <TabsTrigger value="history_context" className="whitespace-nowrap px-3 py-2 text-sm font-medium">
                    History
                  </TabsTrigger>
                  <TabsTrigger value="notes" className="whitespace-nowrap px-3 py-2 text-sm font-medium">
                    Notes
                  </TabsTrigger>
                </TabsList>
              </div>

              <TabsContent value="basic" className="pt-6">
                <Card className="bg-base-200/50 shadow-md border-base-300">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Package className="w-5 h-5 text-primary" />
                      Basic Item Information
                    </CardTitle>
                    <CardDescription>Essential details about your inventory item.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label htmlFor="name">Item Name *</Label>
                          <Input
                            id="name"
                            {...register('name', { required: 'Item Name is required.' })}
                            placeholder="e.g., Victorian Evening Gown"
                            className="bg-base-100"
                          />
                          {errors.name && <p className="text-sm text-error-ink mt-1">{errors.name.message}</p>}
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="description">Description</Label>
                          <Textarea
                            id="description"
                            {...register('description')}
                            placeholder="Detailed description of the item..."
                            rows={3}
                            className="bg-base-100"
                          />
                        </div>

                        {!isEditing && !watchedVariants?.length && (
                          <div className="space-y-2">
                            <Label htmlFor="how-many">How many do you have?</Label>
                            <Input
                              id="how-many"
                              type="number"
                              min="1"
                              {...register('quantity', { valueAsNumber: true, min: 0 })}
                              className="h-11 w-28 bg-base-100"
                            />
                          </div>
                        )}
                      </div>

                      <div className="space-y-4">
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <Label>Categories *</Label>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Info className="w-4 h-4 text-base-content/70 cursor-help" />
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Select one or more categories that best describe this item.</p>
                              </TooltipContent>
                            </Tooltip>
                          </div>
                          <Controller
                            name="categories"
                            control={control}
                            rules={{ required: 'At least one category is required.' }}
                            render={({ field }) => (
                              <Popover open={categoryPickerOpen} onOpenChange={setCategoryPickerOpen}>
                                <PopoverTrigger asChild>
                                  <Button type="button" variant="outline" role="combobox" aria-label="Categories" className="w-full justify-start font-normal bg-base-100 flex-grow">
                                    <Package className="mr-2 h-4 w-4" />
                                    {field.value && field.value.length > 0
                                      ? `${field.value.length} selected`
                                      : `Select categories...`}
                                    <ChevronsUpDown className="ml-auto h-4 w-4 shrink-0 opacity-50" />
                                  </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                                  <Command>
                                    <CommandInput placeholder="Search categories..." />
                                    <CommandEmpty>No categories found.</CommandEmpty>
                                    <CommandList>
                                    <CommandGroup>
                                      {allCategoryOptions.map((option) => (
                                        <CommandItem
                                          key={option.value}
                                          onSelect={() => {
                                            const currentValue = field.value || [];
                                            const newValue = currentValue.includes(option.value)
                                              ? currentValue.filter(val => val !== option.value)
                                              : [...currentValue, option.value];
                                            field.onChange(newValue);
                                          }}
                                        >
                                          <Checkbox
                                            aria-hidden="true"
                                            tabIndex={-1}
                                            checked={field.value?.includes(option.value)}
                                            className="mr-2 h-4 w-4 pointer-events-none"
                                          />
                                          <span className="flex items-center gap-2">
                                            {option.icon && <option.icon className="w-4 h-4" />}
                                            {option.label}
                                          </span>
                                        </CommandItem>
                                      ))}
                                    </CommandGroup>
                                    </CommandList>
                                  </Command>
                                  <div className="border-t border-base-300 p-1">
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="sm"
                                      className="w-full justify-start"
                                      onClick={() => {
                                        setCategoryPickerOpen(false);
                                        setShowAddCategoryDialog(true);
                                      }}
                                    >
                                      <Plus className="w-4 h-4 mr-2" /> New category
                                    </Button>
                                  </div>
                                </PopoverContent>
                              </Popover>
                            )}
                          />
                          {errors.categories && <p className="text-sm text-error-ink mt-1">{errors.categories.message}</p>}
                          {watchedCategories?.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-2">
                              {watchedCategories.map(val => (
                                <Badge key={val} variant="secondary">{allCategoryOptions.find(o => o.value === val)?.label || val}</Badge>
                              ))}
                            </div>
                          )}
                          {watchedCategories?.length > 0 && (
                            <Button type="button" variant="link" className="h-auto p-0" onClick={() => setActiveTab('details')}>
                              Fill in the {watchedCategories.map((val) => allCategoryOptions.find((o) => o.value === val)?.label || val).join(' and ').toLowerCase()} details
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>

                    {newCount > 1 && (
                      <div className="mt-6 space-y-4 border-t border-base-300 pt-4">
                        <div role="group" aria-label="How to record them" className="grid gap-2 sm:grid-cols-2">
                          {[
                            [true, 'A record for each one', 'Its own serial number, photos, condition, label and history'],
                            [false, 'One record for all', `One label and a quantity of ${newCount}`],
                          ].map(([value, title, blurb]) => (
                            <button
                              key={title}
                              type="button"
                              aria-pressed={tracksUnits === value}
                              disabled={value && newCount > MAX_UNITS}
                              onClick={() => setSeparateChoice(value)}
                              className={`rounded-lg border p-3 text-left disabled:opacity-60 ${tracksUnits === value ? 'border-primary bg-primary/10' : 'border-base-300 bg-base-100'}`}
                            >
                              <span className="block text-sm font-semibold">{title}</span>
                              <span className="block text-xs text-base-content/70">{value && newCount > MAX_UNITS ? `Up to ${MAX_UNITS} at a time` : blurb}</span>
                            </button>
                          ))}
                        </div>
                        {tracksUnits && (
                          <>
                            <UnitRows
                              units={unitRows}
                              onChange={(update) => setUnits((prev) => update(Array.from({ length: Math.max(newCount, prev.length) }, (_, i) => prev[i] || emptyUnit())))}
                            />
                            <p className="text-xs text-base-content/70">
                              Serial numbers and photos can be added later. Everything else you fill in, including photos on the Media tab, goes on every unit; a unit with its own photo keeps that instead.
                            </p>
                          </>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Add other tab contents with proper structure */}
              <TabsContent value="identification" className="pt-6">
                <Card className="bg-base-200/50 shadow-md border-base-300">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Fingerprint className="w-5 h-5 text-primary" />
                      Identification & Tracking
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <Label htmlFor="uid">Unique ID (UID)</Label>
                        <Input
                          id="uid"
                          value={watchedUID || ''}
                          readOnly
                          className="bg-base-300 font-mono text-sm cursor-not-allowed"
                          placeholder={isEditing ? "UID will be preserved" : "Generated automatically"}
                        />
                        <p className="text-xs text-base-content/70">
                          {isEditing ? "UIDs cannot be changed after creation" : "Automatically generated based on category"}
                        </p>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="qr_code">QR Code / Barcode</Label>
                        <div className="flex gap-2">
                          <Input
                            id="qr_code"
                            {...register('qr_code')}
                            placeholder="QR code data or barcode..."
                            className="bg-base-100 flex-1"
                          />
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => setShowQRScanner(true)}
                          >
                            <Scan className="w-4 h-4 mr-2" />
                            Scan
                          </Button>
                        </div>
                        <p className="text-xs text-base-content/70">
                          Scan an existing QR code/barcode or enter manually. Leave empty to auto-generate.
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Add remaining tab contents */}
              <TabsContent value="details" className="pt-6">
                <Card className="bg-base-200/50 shadow-md border-base-300">
                  <CardHeader>
                    <CardTitle>Condition and Status</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <Label>Condition</Label>
                        <Controller
                          name="condition"
                          control={control}
                          render={({ field }) => (
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <SelectTrigger aria-label="Condition" className="bg-base-100">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {conditionOptions.map(option => (
                                  <SelectItem key={option.value} value={option.value}>
                                    <span className={option.color}>{option.label}</span>
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          )}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label>Status</Label>
                        <Controller
                          name="status"
                          control={control}
                          render={({ field }) => (
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <SelectTrigger aria-label="Status" className="bg-base-100">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {statusOptions.map(option => (
                                  <SelectItem key={option.value} value={option.value}>
                                    {option.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          )}
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {sections.map((section) => (
                  <Card key={section.slug} className="mt-6 bg-base-200/50 shadow-md border-base-300">
                    <CardHeader>
                      <CardTitle>{section.slug === '_other' ? section.label : `${section.label} Details`}</CardTitle>
                      {section.slug === '_other' && (
                        <CardDescription>Saved earlier, but not asked for by this item's categories.</CardDescription>
                      )}
                    </CardHeader>
                    <CardContent>
                      {section.fields.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                          {section.fields.map((field) => (
                            <DetailField key={field.key} field={field} control={control} register={register} />
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-base-content/70">
                          No extra details to fill in. Choose what this category asks for in Settings, under Manage Categories.
                        </p>
                      )}
                    </CardContent>
                  </Card>
                ))}
                {!categoryKey && (
                  <p className="mt-6 text-sm text-base-content/70">
                    Pick a category on the{' '}
                    <Button type="button" variant="link" className="h-auto p-0" onClick={() => setActiveTab('basic')}>Basic tab</Button>
                    {' '}and its details will appear here.
                  </p>
                )}
              </TabsContent>

              <TabsContent value="media" className="pt-6">
                <Card className="bg-base-200/50 shadow-md border-base-300">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Image className="w-5 h-5 text-primary" />
                      Photos & Media
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="p-4 border-2 border-dashed rounded-lg bg-base-100">
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        ref={fileInputRef}
                        onChange={handlePhotoUpload}
                        className="hidden"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploadingPhotos.length > 0}
                      >
                        {uploadingPhotos.length > 0 ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="w-4 h-4 mr-2" />}
                        Upload Photos
                      </Button>

                      {photos.length > 0 && (
                        <div className="grid grid-cols-1 mt-4 sm:grid-cols-2 gap-4">
                          {photos.map((photo, index) => (
                            <div key={index} className="space-y-3 p-2 border border-base-300 rounded-lg">
                              <img
                                src={photo.url}
                                alt={`Photo ${index + 1}`}
                                className="w-full h-32 object-cover rounded-lg"
                              />
                              <div className="space-y-2">
                                <Input aria-label="Photo caption"
                                  placeholder="Photo caption..."
                                  value={photo.caption}
                                  onChange={(e) => handlePhotoUpdate(index, 'caption', e.target.value)}
                                  className="bg-base-100"
                                />
                                <div className="flex justify-between items-center">
                                  <div className="flex items-center space-x-2">
                                    <Checkbox aria-label="Main photo"
                                      checked={photo.is_primary}
                                      onCheckedChange={() => handleSetPrimaryPhoto(index)}
                                    />
                                    <Label className="text-sm">Primary</Label>
                                  </div>
                                  <Button aria-label={`Delete photo ${index + 1}`}
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handlePhotoDelete(index)}
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="variants" className="pt-6">
                <Card className="bg-base-200/50 shadow-md border-base-300">
                  <CardHeader>
                    <CardTitle>Item Variants</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2 max-w-xs">
                      <Label htmlFor="quantity">Quantity in Stock</Label>
                      <Input
                        id="quantity"
                        type="number"
                        min="0"
                        {...register('quantity', { valueAsNumber: true, min: 0 })}
                        placeholder="1"
                        className="bg-base-100"
                      />
                      {errors.quantity && <p className="text-sm text-error-ink mt-1">{errors.quantity.message}</p>}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="parts" className="pt-6">
                <Card className="bg-base-200/50 shadow-md border-base-300">
                  <CardHeader>
                    <CardTitle>Parts & Components</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => appendPart({ name: "", description: "", condition: "good" })}
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Add Part
                    </Button>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="location_storage" className="pt-6">
                <Card className="bg-base-200/50 shadow-md border-base-300">
                  <CardHeader>
                    <CardTitle>Location & Storage</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <Label>Location</Label>
                        <Controller
                          name="location"
                          control={control}
                          render={({ field }) => (
                            <Select value={field.value || "none"} onValueChange={(value) => field.onChange(value === "none" ? "" : value)}>
                              <SelectTrigger aria-label="Location" className="bg-base-100">
                                <SelectValue placeholder="Select location" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="none">No location</SelectItem>
                                {locations.map((location) => (
                                  <SelectItem key={location.id} value={location.name}>
                                    {location.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          )}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label>Container</Label>
                        <Controller
                          name="container_id"
                          control={control}
                          render={({ field }) => (
                            <Select value={field.value || "none"} onValueChange={(value) => field.onChange(value === "none" ? "" : value)}>
                              <SelectTrigger aria-label="Container" className="bg-base-100">
                                <SelectValue placeholder="Select container" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="none">No container</SelectItem>
                                {containers.map((container) => (
                                  <SelectItem key={container.id} value={container.id}>
                                    {container.name} - {container.location}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          )}
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="history_context" className="pt-6">
                <Card className="bg-base-200/50 shadow-md border-base-300">
                  <CardHeader>
                    <CardTitle>Historical Context</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <Label htmlFor="acquisition_date">Date Acquired</Label>
                        <Input
                          id="acquisition_date"
                          type="date"
                          {...register('acquisition_date')}
                          className="bg-base-100"
                        />
                      </div>
                      {!asksTimePeriod && (
                      <div className="space-y-2">
                        <Label>Time Period</Label>
                        <Controller
                          name="time_period"
                          control={control}
                          render={({ field }) => (
                            <Select value={field.value} onValueChange={field.onChange}>
                              <SelectTrigger aria-label="Time period" className="bg-base-100">
                                <SelectValue placeholder="Select time period" />
                              </SelectTrigger>
                              <SelectContent>
                                {TIME_PERIODS.map(period => (
                                  <SelectItem key={period} value={period}>{period}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          )}
                        />
                      </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="notes" className="pt-6">
                <Card className="bg-base-200/50 shadow-md border-base-300">
                  <CardHeader>
                    <CardTitle>Additional Notes</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <Label htmlFor="notes">Notes</Label>
                      <Textarea
                        id="notes"
                        {...register('notes')}
                        placeholder="Additional notes about this item..."
                        rows={6}
                        className="bg-base-100"
                      />
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>

            <div className="sticky bottom-0 bg-base-100 border-t border-base-300 p-4 -mx-6 -mb-6 mt-8">
              {error && <p role="alert" className="mb-3 text-sm text-error-ink">{error}</p>}
              <div className="flex flex-col sm:flex-row gap-3 justify-end">
                <Button 
                  type="button" 
                  variant="ghost" 
                  onClick={onCancel}
                  className="min-h-[44px] w-full sm:w-auto"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit"
                  className="min-h-[44px] w-full sm:w-auto bg-primary text-primary-content hover:bg-primary-focus"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      {isEditing ? 'Updating...' : 'Creating...'}
                    </>
                  ) : (
                    isEditing ? 'Update Item' : tracksUnits ? `Create ${newCount} Items` : 'Create Item'
                  )}
                </Button>
              </div>
            </div>
          </form>

          <CategoryDialog
            open={showAddCategoryDialog}
            onOpenChange={setShowAddCategoryDialog}
            categories={categories}
            onSaved={handleCategoryAdded}
          />

          <ItemQRScanner
            isOpen={showQRScanner}
            onClose={() => setShowQRScanner(false)}
            onQRCodeAssigned={handleQRCodeAssigned}
            currentQRCode={watchedQRCode}
          />
        </div>
      </div>
    </div>
  );
}