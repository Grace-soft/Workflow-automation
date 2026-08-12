import React, { useState, useEffect, useMemo } from 'react';
import { 
  Package, Search, Filter, Plus, FileText, Download, Upload, 
  CheckCircle2, XCircle, AlertCircle, Edit, Trash2, Eye, RefreshCw, 
  Layers, ShieldCheck, Box, Sliders, ChevronLeft, ChevronRight, 
  Database, Tag, Barcode, Scale, Wrench, Building2, Clock, DollarSign,
  Info, Check, ArrowUpDown, X, ExternalLink
} from 'lucide-react';
import { Product, ProductType, ManufacturingType, WorkCenter, QCPlan, OperationMaster } from '../../types';

interface ProductMasterViewProps {
  onNavigate?: (view: string, id?: string) => void;
}

export function ProductMasterView({ onNavigate }: ProductMasterViewProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [workCenters, setWorkCenters] = useState<WorkCenter[]>([]);
  const [qcPlans, setQcPlans] = useState<QCPlan[]>([]);
  const [operations, setOperations] = useState<OperationMaster[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [qcFilter, setQcFilter] = useState<string>('ALL');
  const [batchFilter, setBatchFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Modals
  const [isAddEditModalOpen, setIsAddEditModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [activeTab, setActiveTab] = useState<'basic' | 'identification' | 'manufacturing' | 'inventory'>('basic');
  const [formError, setFormError] = useState<string | null>(null);

  // View Details Drawer
  const [viewingProduct, setViewingProduct] = useState<Product | null>(null);
  const [detailTab, setDetailTab] = useState<'overview' | 'mfg_qc' | 'inventory' | 'related'>('overview');

  // Related Records count state for viewingProduct
  const [relatedCounts, setRelatedCounts] = useState({
    productionOrders: 0,
    workOrders: 0,
    qcInspections: 0,
    batches: 0,
    ncrs: 0,
    boms: 0
  });

  // Import Modal
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importJsonText, setImportJsonText] = useState('');
  const [importing, setImporting] = useState(false);

  // Form State
  const [formData, setFormData] = useState<Partial<Product>>({
    productCode: '',
    name: '',
    description: '',
    productType: 'Finished Goods',
    category: 'General',
    subCategory: '',
    brand: '',
    unit: 'Units',
    alternateUom: '',
    conversionFactor: 1,
    sku: '',
    barcode: '',
    hsnCode: '',
    batchTracking: false,
    serialTracking: false,
    expiryTracking: false,
    manufacturingType: 'Make',
    productionUom: 'Units',
    standardProductionTime: 30,
    standardBatchQuantity: 100,
    leadTime: 3,
    defaultWorkCenterId: '',
    defaultWorkCenterName: '',
    defaultOperationId: '',
    defaultOperationName: '',
    qcRequired: false,
    defaultQcPlanId: '',
    defaultQcPlanNo: '',
    inspectionType: 'In-Process',
    openingStock: 0,
    minStock: 10,
    maxStock: 500,
    reorderLevel: 25,
    safetyStock: 15,
    warehouse: 'Main Factory Warehouse',
    storageLocation: 'Shelf A-01',
    standardCost: 0,
    purchaseCost: 0,
    productionCost: 0,
    sellingPrice: 0,
    currency: 'USD ($)',
    status: 'Active',
    isActive: true
  });

  useEffect(() => {
    fetchProducts();
    fetchWorkCentersAndQcPlans();
  }, []);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/mfg/products');
      if (res.ok) {
        const data = await res.json();
        setProducts(data);
      } else {
        setError('Failed to fetch product master list.');
      }
    } catch (err) {
      setError('Error connecting to backend server.');
    } finally {
      setLoading(false);
    }
  };

  const fetchWorkCentersAndQcPlans = async () => {
    try {
      const [wcRes, qcRes, opRes] = await Promise.all([
        fetch('/api/mfg/work-centers'),
        fetch('/api/mfg/qc-plans'),
        fetch('/api/mfg/operations')
      ]);
      if (wcRes.ok) setWorkCenters(await wcRes.ok ? await wcRes.json() : []);
      if (qcRes.ok) setQcPlans(await qcRes.ok ? await qcRes.json() : []);
      if (opRes.ok) setOperations(await opRes.ok ? await opRes.json() : []);
    } catch (e) {
      console.warn('Could not load lookup tables');
    }
  };

  // Extract Categories
  const categories = useMemo(() => {
    const set = new Set<string>();
    products.forEach(p => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set);
  }, [products]);

  // Filtered Products
  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const term = searchTerm.toLowerCase();
      const matchesSearch = 
        !term || 
        p.productCode.toLowerCase().includes(term) ||
        p.name.toLowerCase().includes(term) ||
        (p.sku && p.sku.toLowerCase().includes(term)) ||
        (p.barcode && p.barcode.toLowerCase().includes(term)) ||
        (p.hsnCode && p.hsnCode.toLowerCase().includes(term)) ||
        (p.category && p.category.toLowerCase().includes(term));

      const matchesType = typeFilter === 'ALL' || p.productType === typeFilter;
      const matchesCat = categoryFilter === 'ALL' || p.category === categoryFilter;
      const matchesQc = qcFilter === 'ALL' || (qcFilter === 'YES' ? p.qcRequired : !p.qcRequired);
      const matchesBatch = batchFilter === 'ALL' || (batchFilter === 'YES' ? p.batchTracking : !p.batchTracking);
      const matchesStatus = statusFilter === 'ALL' || (p.status || (p.isActive ? 'Active' : 'Inactive')) === statusFilter;

      return matchesSearch && matchesType && matchesCat && matchesQc && matchesBatch && matchesStatus;
    });
  }, [products, searchTerm, typeFilter, categoryFilter, qcFilter, batchFilter, statusFilter]);

  // Pagination Logic
  const totalPages = Math.ceil(filteredProducts.length / pageSize) || 1;
  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredProducts.slice(start, start + pageSize);
  }, [filteredProducts, currentPage, pageSize]);

  // Unique Code Generator
  const generateUniqueCode = (type: string) => {
    const prefixMap: Record<string, string> = {
      'Raw Material': 'RM',
      'Semi Finished': 'SFG',
      'Finished Goods': 'PRD',
      'Consumable': 'CNS',
      'Packing Material': 'PKG',
      'Spare': 'SPR',
      'Service': 'SRV'
    };
    const prefix = prefixMap[type] || 'PRD';
    const rand = Math.floor(1000 + Math.random() * 9000);
    return `${prefix}-${new Date().getFullYear()}-${rand}`;
  };

  const handleOpenAddModal = () => {
    setEditingProduct(null);
    setFormError(null);
    const initialType: ProductType = 'Finished Goods';
    setFormData({
      productCode: generateUniqueCode(initialType),
      name: '',
      description: '',
      productType: initialType,
      category: 'General Assembly',
      subCategory: '',
      brand: 'Grace FlowX',
      unit: 'Units',
      alternateUom: '',
      conversionFactor: 1,
      sku: '',
      barcode: '',
      hsnCode: '',
      batchTracking: false,
      serialTracking: false,
      expiryTracking: false,
      manufacturingType: 'Make',
      productionUom: 'Units',
      standardProductionTime: 30,
      standardBatchQuantity: 100,
      leadTime: 3,
      defaultWorkCenterId: workCenters[0]?.id || '',
      defaultWorkCenterName: workCenters[0]?.name || '',
      defaultOperationId: operations[0]?.id || '',
      defaultOperationName: operations[0]?.name || '',
      qcRequired: true,
      defaultQcPlanId: qcPlans[0]?.id || '',
      defaultQcPlanNo: qcPlans[0]?.planNumber || '',
      inspectionType: 'In-Process',
      openingStock: 100,
      minStock: 20,
      maxStock: 500,
      reorderLevel: 50,
      safetyStock: 15,
      warehouse: 'Main Factory Warehouse',
      storageLocation: 'Bin A-01',
      standardCost: 50.00,
      purchaseCost: 35.00,
      productionCost: 45.00,
      sellingPrice: 85.00,
      currency: 'USD ($)',
      status: 'Active',
      isActive: true
    });
    setActiveTab('basic');
    setIsAddEditModalOpen(true);
  };

  const handleOpenEditModal = (product: Product) => {
    setEditingProduct(product);
    setFormError(null);
    setFormData({ ...product });
    setActiveTab('basic');
    setIsAddEditModalOpen(true);
  };

  const handleToggleStatus = async (product: Product) => {
    const nextStatus = product.status === 'Active' ? 'Inactive' : 'Active';
    try {
      const res = await fetch(`/api/mfg/products/${product.id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus })
      });
      if (res.ok) {
        setProducts(prev => prev.map(p => p.id === product.id ? { ...p, status: nextStatus, isActive: nextStatus === 'Active' } : p));
        setSuccessMessage(`Product ${product.productCode} status updated to ${nextStatus}.`);
        setTimeout(() => setSuccessMessage(null), 3500);
      }
    } catch (e) {
      setError('Failed to toggle status.');
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    if (!window.confirm(`Are you sure you want to delete Product "${product.productCode} - ${product.name}"?`)) return;
    try {
      const res = await fetch(`/api/mfg/products/${product.id}`, { method: 'DELETE' });
      if (res.ok) {
        setProducts(prev => prev.filter(p => p.id !== product.id));
        setSuccessMessage(`Product ${product.productCode} deleted successfully.`);
        setTimeout(() => setSuccessMessage(null), 3500);
      } else {
        setError('Could not delete product.');
      }
    } catch (e) {
      setError('Error communicating with backend.');
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formData.productCode || !formData.name) {
      setFormError('Product Code and Product Name are mandatory.');
      return;
    }

    // Check duplicate code client-side
    const codeDup = products.find(
      p => p.productCode.toLowerCase() === formData.productCode?.trim().toLowerCase() && p.id !== editingProduct?.id
    );
    if (codeDup) {
      setFormError(`Product Code "${formData.productCode}" is already in use.`);
      return;
    }

    try {
      const url = editingProduct ? `/api/mfg/products/${editingProduct.id}` : '/api/mfg/products';
      const method = editingProduct ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      if (res.ok) {
        const saved: Product = await res.json();
        if (editingProduct) {
          setProducts(prev => prev.map(p => p.id === saved.id ? saved : p));
          setSuccessMessage(`Product "${saved.productCode}" updated successfully.`);
        } else {
          setProducts(prev => [saved, ...prev]);
          setSuccessMessage(`New Product "${saved.productCode}" created successfully!`);
        }
        setIsAddEditModalOpen(false);
        setTimeout(() => setSuccessMessage(null), 3500);
      } else {
        const errJson = await res.json();
        setFormError(errJson.error || 'Failed to save product.');
      }
    } catch (err) {
      setFormError('Error saving product to backend.');
    }
  };

  const handleViewProduct = async (product: Product) => {
    setViewingProduct(product);
    setDetailTab('overview');

    // Fetch related records count for complete traceability
    try {
      const [poRes, woRes, qcRes] = await Promise.all([
        fetch('/api/mfg/production-orders'),
        fetch('/api/mfg/work-orders'),
        fetch('/api/mfg/qc-inspections')
      ]);

      let pos = [], wos = [], qcs = [];
      if (poRes.ok) pos = await poRes.json();
      if (woRes.ok) wos = await woRes.json();
      if (qcRes.ok) qcs = await qcRes.json();

      const matchedPos = pos.filter((p: any) => p.productId === product.id || p.productCode === product.productCode);
      const matchedWos = wos.filter((w: any) => w.productId === product.id || w.productCode === product.productCode);
      const matchedQcs = qcs.filter((q: any) => q.productId === product.id || q.productCode === product.productCode);

      setRelatedCounts({
        productionOrders: matchedPos.length,
        workOrders: matchedWos.length,
        qcInspections: matchedQcs.length,
        batches: product.batchTracking ? matchedPos.length : 0,
        ncrs: 0,
        boms: product.bomItems?.length || 0
      });
    } catch (e) {
      console.warn('Error fetching related counts');
    }
  };

  // Export CSV
  const handleExportCsv = () => {
    if (filteredProducts.length === 0) return;

    const headers = [
      'Product Code', 'Name', 'Type', 'Category', 'Sub Category', 'Brand',
      'UOM', 'SKU', 'Barcode', 'HSN Code', 'Batch Tracking', 'Serial Tracking',
      'QC Required', 'Make/Buy', 'Work Center', 'Opening Stock', 'Standard Cost', 'Status'
    ];

    const rows = filteredProducts.map(p => [
      `"${p.productCode}"`,
      `"${p.name.replace(/"/g, '""')}"`,
      `"${p.productType}"`,
      `"${p.category}"`,
      `"${p.subCategory || ''}"`,
      `"${p.brand || ''}"`,
      `"${p.unit || p.uom}"`,
      `"${p.sku || ''}"`,
      `"${p.barcode || ''}"`,
      `"${p.hsnCode || ''}"`,
      p.batchTracking ? 'Yes' : 'No',
      p.serialTracking ? 'Yes' : 'No',
      p.qcRequired ? 'Yes' : 'No',
      `"${p.manufacturingType}"`,
      `"${p.defaultWorkCenterName || ''}"`,
      p.openingStock || 0,
      p.standardCost || 0,
      p.status || (p.isActive ? 'Active' : 'Inactive')
    ]);

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Product_Master_Export_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Bulk Import Submit
  const handleBulkImport = async () => {
    if (!importJsonText.trim()) return;
    setImporting(true);
    try {
      let parsed = [];
      try {
        parsed = JSON.parse(importJsonText);
      } catch (e) {
        // Fallback simple CSV parser
        const lines = importJsonText.split('\n').map(l => l.trim()).filter(Boolean);
        if (lines.length > 1) {
          const headers = lines[0].split(',').map(h => h.replace(/"/g, '').trim());
          parsed = lines.slice(1).map(line => {
            const cols = line.split(',').map(c => c.replace(/"/g, '').trim());
            const obj: any = {};
            headers.forEach((h, idx) => {
              obj[h] = cols[idx] || '';
            });
            return obj;
          });
        }
      }

      const res = await fetch('/api/mfg/products/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: parsed })
      });

      if (res.ok) {
        const result = await res.json();
        setSuccessMessage(`Successfully imported ${result.importedCount} products. (${result.skippedCount} skipped / duplicates)`);
        setIsImportModalOpen(false);
        setImportJsonText('');
        fetchProducts();
        setTimeout(() => setSuccessMessage(null), 4000);
      } else {
        setError('Failed to import products.');
      }
    } catch (e) {
      setError('Invalid import data format. Use JSON array or CSV.');
    } finally {
      setImporting(false);
    }
  };

  // Top Metrics
  const activeCount = useMemo(() => products.filter(p => (p.status || (p.isActive ? 'Active' : 'Inactive')) === 'Active').length, [products]);
  const finishedGoodsCount = useMemo(() => products.filter(p => p.productType === 'Finished Goods').length, [products]);
  const qcMandatoryCount = useMemo(() => products.filter(p => p.qcRequired).length, [products]);
  const batchTrackedCount = useMemo(() => products.filter(p => p.batchTracking).length, [products]);

  return (
    <div className="p-6 space-y-6 bg-slate-900 min-h-screen text-slate-100">
      {/* HEADER & BREADCRUMBS */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-400 uppercase tracking-wider mb-1">
            <span className="cursor-pointer hover:underline" onClick={() => onNavigate?.('masters')}>Masters</span>
            <span>/</span>
            <span className="text-white font-bold">Product Master</span>
          </div>
          <h1 className="text-2xl font-black tracking-tight text-white flex items-center gap-3">
            <Package className="w-7 h-7 text-indigo-500" />
            Product Master
          </h1>
          <p className="text-slate-400 text-xs mt-1">
            Central repository for raw materials, semi-finished assemblies, finished goods & quality specifications.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsImportModalOpen(true)}
            className="flex items-center gap-2 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg border border-slate-700 transition"
          >
            <Upload className="w-4 h-4 text-slate-400" />
            <span>Import</span>
          </button>

          <button
            onClick={handleExportCsv}
            className="flex items-center gap-2 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg border border-slate-700 transition"
          >
            <Download className="w-4 h-4 text-slate-400" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={handleOpenAddModal}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white text-xs font-bold rounded-lg shadow-lg shadow-indigo-600/30 transition transform active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Add Product</span>
          </button>
        </div>
      </div>

      {/* SUCCESS / ERROR ALERTS */}
      {successMessage && (
        <div className="flex items-center gap-3 p-4 bg-emerald-950/80 border border-emerald-500/50 text-emerald-200 text-xs font-medium rounded-xl shadow-lg animate-in fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center justify-between p-4 bg-rose-950/80 border border-rose-500/50 text-rose-200 text-xs font-medium rounded-xl shadow-lg">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="text-rose-400 hover:text-rose-200"><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* METRIC SUMMARY CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="p-4 bg-slate-800/80 border border-slate-700/70 rounded-xl">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Products</span>
            <Package className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-2xl font-black text-white">{products.length}</div>
          <p className="text-[10px] text-slate-400 mt-1">Catalog Master items</p>
        </div>

        <div className="p-4 bg-slate-800/80 border border-slate-700/70 rounded-xl">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Active</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-emerald-400">{activeCount}</div>
          <p className="text-[10px] text-slate-400 mt-1">Available for WO & BOM</p>
        </div>

        <div className="p-4 bg-slate-800/80 border border-slate-700/70 rounded-xl">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Finished Goods</span>
            <Box className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-black text-amber-300">{finishedGoodsCount}</div>
          <p className="text-[10px] text-slate-400 mt-1">Salable items</p>
        </div>

        <div className="p-4 bg-slate-800/80 border border-slate-700/70 rounded-xl">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Mandatory QC</span>
            <ShieldCheck className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-2xl font-black text-blue-400">{qcMandatoryCount}</div>
          <p className="text-[10px] text-slate-400 mt-1">Require inspection</p>
        </div>

        <div className="p-4 bg-slate-800/80 border border-slate-700/70 rounded-xl col-span-2 md:col-span-1">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Batch Tracked</span>
            <Layers className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-2xl font-black text-purple-300">{batchTrackedCount}</div>
          <p className="text-[10px] text-slate-400 mt-1">Lot genealogy enabled</p>
        </div>
      </div>

      {/* FILTER & SEARCH BAR */}
      <div className="p-4 bg-slate-800/90 border border-slate-700/80 rounded-xl space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-6 gap-3">
          {/* Search */}
          <div className="md:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search code, name, SKU, HSN..."
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              className="w-full pl-9 pr-4 py-2 bg-slate-900 border border-slate-700 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>

          {/* Product Type */}
          <div>
            <select
              value={typeFilter}
              onChange={(e) => { setTypeFilter(e.target.value); setCurrentPage(1); }}
              className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
            >
              <option value="ALL">All Types</option>
              <option value="Finished Goods">Finished Goods</option>
              <option value="Semi Finished">Semi Finished</option>
              <option value="Raw Material">Raw Material</option>
              <option value="Consumable">Consumable</option>
              <option value="Packing Material">Packing Material</option>
            </select>
          </div>

          {/* Category */}
          <div>
            <select
              value={categoryFilter}
              onChange={(e) => { setCategoryFilter(e.target.value); setCurrentPage(1); }}
              className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
            >
              <option value="ALL">All Categories</option>
              {categories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          {/* QC Required */}
          <div>
            <select
              value={qcFilter}
              onChange={(e) => { setQcFilter(e.target.value); setCurrentPage(1); }}
              className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
            >
              <option value="ALL">QC Status (All)</option>
              <option value="YES">QC Mandatory</option>
              <option value="NO">No QC Required</option>
            </select>
          </div>

          {/* Status */}
          <div>
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
              className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
            >
              <option value="ALL">Status (All)</option>
              <option value="Active">Active Only</option>
              <option value="Inactive">Inactive Only</option>
            </select>
          </div>
        </div>

        {(searchTerm || typeFilter !== 'ALL' || categoryFilter !== 'ALL' || qcFilter !== 'ALL' || statusFilter !== 'ALL') && (
          <div className="flex items-center justify-between text-xs text-slate-400 pt-1 border-t border-slate-700/50">
            <span>Showing {filteredProducts.length} of {products.length} products</span>
            <button
              onClick={() => {
                setSearchTerm('');
                setTypeFilter('ALL');
                setCategoryFilter('ALL');
                setQcFilter('ALL');
                setBatchFilter('ALL');
                setStatusFilter('ALL');
                setCurrentPage(1);
              }}
              className="text-indigo-400 hover:text-indigo-300 font-semibold"
            >
              Clear Filters
            </button>
          </div>
        )}
      </div>

      {/* PRODUCTS DATA TABLE */}
      <div className="bg-slate-800/90 border border-slate-700/80 rounded-xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-950/60 border-b border-slate-700 text-slate-400 font-extrabold uppercase tracking-wider">
                <th className="p-3.5 pl-4">Product Code & Name</th>
                <th className="p-3.5">Type & Category</th>
                <th className="p-3.5">UOM</th>
                <th className="p-3.5">Tracking</th>
                <th className="p-3.5">Mfg Details</th>
                <th className="p-3.5">QC Requirements</th>
                <th className="p-3.5">Stock & Cost</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 pr-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/60 text-slate-200 font-medium">
              {loading ? (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-slate-400">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto text-indigo-400 mb-2" />
                    <span>Loading Product Master Catalog...</span>
                  </td>
                </tr>
              ) : paginatedProducts.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-10 text-center text-slate-400">
                    <Package className="w-10 h-10 mx-auto text-slate-600 mb-2" />
                    <p className="font-bold text-slate-300 text-sm">No products found matching filters.</p>
                    <p className="text-xs text-slate-500 mt-1">Try resetting filters or click "Add Product" to create one.</p>
                  </td>
                </tr>
              ) : (
                paginatedProducts.map((p) => {
                  const currentStatus = p.status || (p.isActive ? 'Active' : 'Inactive');
                  return (
                    <tr key={p.id} className="hover:bg-slate-700/40 transition">
                      {/* Code & Name */}
                      <td className="p-3.5 pl-4">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-indigo-300 bg-indigo-950/80 px-2 py-0.5 rounded border border-indigo-700/50">
                            {p.productCode}
                          </span>
                        </div>
                        <div className="font-bold text-white text-xs mt-1 truncate max-w-[200px]" title={p.name}>
                          {p.name}
                        </div>
                        {p.sku && <span className="text-[10px] text-slate-400 font-mono">SKU: {p.sku}</span>}
                      </td>

                      {/* Type & Category */}
                      <td className="p-3.5">
                        <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          p.productType === 'Finished Goods' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
                          p.productType === 'Semi Finished' ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30' :
                          p.productType === 'Raw Material' ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30' :
                          'bg-slate-700 text-slate-300'
                        }`}>
                          {p.productType}
                        </span>
                        <div className="text-[11px] text-slate-300 mt-1">{p.category}</div>
                      </td>

                      {/* UOM */}
                      <td className="p-3.5 font-semibold text-slate-200">
                        {p.unit || p.uom}
                        {p.alternateUom && (
                          <div className="text-[10px] text-slate-400">Alt: {p.alternateUom} (1:{p.conversionFactor || 1})</div>
                        )}
                      </td>

                      {/* Tracking */}
                      <td className="p-3.5">
                        <div className="flex flex-col gap-1">
                          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded w-fit ${p.batchTracking ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-500'}`}>
                            Batch: {p.batchTracking ? 'Yes' : 'No'}
                          </span>
                          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded w-fit ${p.serialTracking ? 'bg-cyan-500/20 text-cyan-300' : 'bg-slate-800 text-slate-500'}`}>
                            Serial: {p.serialTracking ? 'Yes' : 'No'}
                          </span>
                        </div>
                      </td>

                      {/* Mfg Details */}
                      <td className="p-3.5">
                        <div className="font-semibold text-slate-200">{p.manufacturingType || 'Make'}</div>
                        <div className="text-[10px] text-slate-400 truncate max-w-[140px]" title={p.defaultWorkCenterName}>
                          {p.defaultWorkCenterName || 'Default Center'}
                        </div>
                        <div className="text-[10px] text-slate-400">Lead: {p.leadTime || 1}d</div>
                      </td>

                      {/* QC Requirements */}
                      <td className="p-3.5">
                        {p.qcRequired ? (
                          <div>
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded">
                              <ShieldCheck className="w-3 h-3 text-emerald-400" />
                              QC Mandatory
                            </span>
                            <div className="text-[10px] text-slate-400 mt-0.5">{p.inspectionType || 'In-Process'}</div>
                          </div>
                        ) : (
                          <span className="text-[10px] text-slate-500 font-medium">No Inspection</span>
                        )}
                      </td>

                      {/* Stock & Cost */}
                      <td className="p-3.5">
                        <div className="font-bold text-white">{p.openingStock || 0} {p.unit || p.uom}</div>
                        <div className="text-[10px] text-indigo-300 font-mono mt-0.5">
                          Cost: ${p.standardCost?.toFixed(2) || '0.00'}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="p-3.5">
                        <button
                          onClick={() => handleToggleStatus(p)}
                          title="Click to toggle status"
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold cursor-pointer transition ${
                            currentStatus === 'Active' 
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/30' 
                              : 'bg-rose-500/20 text-rose-300 border border-rose-500/40 hover:bg-rose-500/30'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${currentStatus === 'Active' ? 'bg-emerald-400' : 'bg-rose-400'}`} />
                          {currentStatus}
                        </button>
                      </td>

                      {/* Actions */}
                      <td className="p-3.5 pr-4 text-right space-x-1">
                        <button
                          onClick={() => handleViewProduct(p)}
                          title="View Details & Related Records"
                          className="p-1.5 bg-slate-700/80 hover:bg-slate-600 text-slate-200 rounded-md transition"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => handleOpenEditModal(p)}
                          title="Edit Product"
                          className="p-1.5 bg-indigo-900/60 hover:bg-indigo-700/80 text-indigo-200 rounded-md transition"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => handleDeleteProduct(p)}
                          title="Delete Product"
                          className="p-1.5 bg-rose-900/60 hover:bg-rose-700/80 text-rose-200 rounded-md transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* PAGINATION FOOTER */}
        <div className="p-4 bg-slate-950/80 border-t border-slate-700/80 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span>Rows per page:</span>
            <select
              value={pageSize}
              onChange={(e) => { setPageSize(Number(e.target.value)); setCurrentPage(1); }}
              className="bg-slate-900 border border-slate-700 text-white rounded px-2 py-1 text-xs focus:outline-none"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
            <span className="ml-2">
              Showing {filteredProducts.length > 0 ? (currentPage - 1) * pageSize + 1 : 0} to {Math.min(currentPage * pageSize, filteredProducts.length)} of {filteredProducts.length} items
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              className="px-3 py-1 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed rounded text-slate-200 font-semibold border border-slate-700 transition"
            >
              Previous
            </button>
            <span className="font-mono text-white px-2">Page {currentPage} of {totalPages}</span>
            <button
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              className="px-3 py-1 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed rounded text-slate-200 font-semibold border border-slate-700 transition"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* ADD / EDIT PRODUCT MODAL */}
      {isAddEditModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Package className="w-6 h-6 text-indigo-400" />
                <div>
                  <h3 className="text-lg font-extrabold text-white">
                    {editingProduct ? `Edit Product Master: ${editingProduct.productCode}` : 'Create New Product Master'}
                  </h3>
                  <p className="text-xs text-slate-400">Fill in mandatory identification, manufacturing & inventory fields.</p>
                </div>
              </div>
              <button onClick={() => setIsAddEditModalOpen(false)} className="text-slate-400 hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Tabs */}
            <div className="flex border-b border-slate-800 bg-slate-950/60 px-6 pt-2">
              {[
                { id: 'basic', label: '1. Basic Info', icon: Info },
                { id: 'identification', label: '2. Identification & Tracking', icon: Barcode },
                { id: 'manufacturing', label: '3. Mfg & Quality Specs', icon: Wrench },
                { id: 'inventory', label: '4. Inventory & Costing', icon: Scale },
              ].map(tab => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-2 transition ${
                      activeTab === tab.id 
                        ? 'border-indigo-500 text-indigo-400 bg-slate-900' 
                        : 'border-transparent text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Form Content */}
            <form onSubmit={handleSaveProduct} className="flex-1 overflow-y-auto p-6 space-y-5">
              {formError && (
                <div className="p-3 bg-rose-950/80 border border-rose-500/50 text-rose-200 text-xs rounded-lg flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* TAB 1: BASIC INFORMATION */}
              {activeTab === 'basic' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">Product Code *</label>
                      <input
                        type="text"
                        required
                        value={formData.productCode || ''}
                        onChange={e => setFormData({ ...formData, productCode: e.target.value })}
                        placeholder="e.g. PRD-ALU-101"
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white font-mono focus:border-indigo-500"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-xs font-bold text-slate-300 mb-1">Product Name *</label>
                      <input
                        type="text"
                        required
                        value={formData.name || ''}
                        onChange={e => setFormData({ ...formData, name: e.target.value })}
                        placeholder="e.g. Precision CNC Machined Aluminum Casing v3"
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white focus:border-indigo-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">Product Type *</label>
                      <select
                        value={formData.productType || 'Finished Goods'}
                        onChange={e => {
                          const newType = e.target.value as ProductType;
                          setFormData({ 
                            ...formData, 
                            productType: newType,
                            productCode: !editingProduct ? generateUniqueCode(newType) : (formData.productCode || '')
                          });
                        }}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white focus:border-indigo-500"
                      >
                        <option value="Finished Goods">Finished Goods</option>
                        <option value="Semi Finished">Semi Finished</option>
                        <option value="Raw Material">Raw Material</option>
                        <option value="Consumable">Consumable</option>
                        <option value="Packing Material">Packing Material</option>
                        <option value="Spare">Spare</option>
                        <option value="Service">Service</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">Category</label>
                      <input
                        type="text"
                        value={formData.category || ''}
                        onChange={e => setFormData({ ...formData, category: e.target.value })}
                        placeholder="e.g. Aerospace Components"
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white focus:border-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">Sub-Category</label>
                      <input
                        type="text"
                        value={formData.subCategory || ''}
                        onChange={e => setFormData({ ...formData, subCategory: e.target.value })}
                        placeholder="e.g. Enclosures"
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white focus:border-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">Brand / Make</label>
                      <input
                        type="text"
                        value={formData.brand || ''}
                        onChange={e => setFormData({ ...formData, brand: e.target.value })}
                        placeholder="e.g. Grace Precision"
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white focus:border-indigo-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">Base UOM (Unit of Measure) *</label>
                      <select
                        value={formData.unit || 'Units'}
                        onChange={e => setFormData({ ...formData, unit: e.target.value, uom: e.target.value })}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white focus:border-indigo-500"
                      >
                        <option value="Units">Units</option>
                        <option value="pcs">pcs (Pieces)</option>
                        <option value="kg">kg (Kilogram)</option>
                        <option value="L">L (Liter)</option>
                        <option value="m">m (Meter)</option>
                        <option value="Box">Box</option>
                        <option value="Set">Set</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">Alternate UOM</label>
                      <input
                        type="text"
                        value={formData.alternateUom || ''}
                        onChange={e => setFormData({ ...formData, alternateUom: e.target.value })}
                        placeholder="e.g. Box (10 Units)"
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white focus:border-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">Conversion Factor</label>
                      <input
                        type="number"
                        min="1"
                        value={formData.conversionFactor || 1}
                        onChange={e => setFormData({ ...formData, conversionFactor: Number(e.target.value) })}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white focus:border-indigo-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Description & Specs</label>
                    <textarea
                      rows={3}
                      value={formData.description || ''}
                      onChange={e => setFormData({ ...formData, description: e.target.value })}
                      placeholder="Detailed manufacturing description, material specs, surface finishing requirements..."
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white focus:border-indigo-500"
                    />
                  </div>
                </div>
              )}

              {/* TAB 2: IDENTIFICATION & TRACKING */}
              {activeTab === 'identification' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">SKU Number</label>
                      <input
                        type="text"
                        value={formData.sku || ''}
                        onChange={e => setFormData({ ...formData, sku: e.target.value })}
                        placeholder="e.g. SKU-ALU-CAS-001"
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white font-mono focus:border-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">Barcode / EAN / UPC</label>
                      <input
                        type="text"
                        value={formData.barcode || ''}
                        onChange={e => setFormData({ ...formData, barcode: e.target.value })}
                        placeholder="e.g. 8901234567890"
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white font-mono focus:border-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">HSN / SAC Code</label>
                      <input
                        type="text"
                        value={formData.hsnCode || ''}
                        onChange={e => setFormData({ ...formData, hsnCode: e.target.value })}
                        placeholder="e.g. 88033000"
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white font-mono focus:border-indigo-500"
                      />
                    </div>
                  </div>

                  <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-3">
                    <h4 className="text-xs font-extrabold text-indigo-400 uppercase tracking-wider">Lot & Serial Traceability Settings</h4>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                      <label className="flex items-center gap-3 p-3 bg-slate-900 border border-slate-700/80 rounded-lg cursor-pointer hover:bg-slate-800/80">
                        <input
                          type="checkbox"
                          checked={formData.batchTracking || false}
                          onChange={e => setFormData({ ...formData, batchTracking: e.target.checked })}
                          className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 bg-slate-950 border-slate-700"
                        />
                        <div>
                          <div className="text-xs font-bold text-white">Batch / Lot Tracking</div>
                          <p className="text-[10px] text-slate-400">Mandatory Lot # on Work Orders</p>
                        </div>
                      </label>

                      <label className="flex items-center gap-3 p-3 bg-slate-900 border border-slate-700/80 rounded-lg cursor-pointer hover:bg-slate-800/80">
                        <input
                          type="checkbox"
                          checked={formData.serialTracking || false}
                          onChange={e => setFormData({ ...formData, serialTracking: e.target.checked })}
                          className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 bg-slate-950 border-slate-700"
                        />
                        <div>
                          <div className="text-xs font-bold text-white">Serial Number Tracking</div>
                          <p className="text-[10px] text-slate-400">Individual unit serialization</p>
                        </div>
                      </label>

                      <label className="flex items-center gap-3 p-3 bg-slate-900 border border-slate-700/80 rounded-lg cursor-pointer hover:bg-slate-800/80">
                        <input
                          type="checkbox"
                          checked={formData.expiryTracking || false}
                          onChange={e => setFormData({ ...formData, expiryTracking: e.target.checked })}
                          className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 bg-slate-950 border-slate-700"
                        />
                        <div>
                          <div className="text-xs font-bold text-white">Shelf Life / Expiry</div>
                          <p className="text-[10px] text-slate-400">Track shelf life & expiration dates</p>
                        </div>
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: MANUFACTURING & QUALITY SPECS */}
              {activeTab === 'manufacturing' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">Make / Buy Strategy</label>
                      <select
                        value={formData.manufacturingType || 'Make'}
                        onChange={e => setFormData({ ...formData, manufacturingType: e.target.value as ManufacturingType })}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white focus:border-indigo-500"
                      >
                        <option value="Make">Make (In-House)</option>
                        <option value="Buy">Buy (Procured)</option>
                        <option value="Make & Buy">Make & Buy (Subcontract)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">Std Production Time (mins)</label>
                      <input
                        type="number"
                        value={formData.standardProductionTime || 0}
                        onChange={e => setFormData({ ...formData, standardProductionTime: Number(e.target.value) })}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white focus:border-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">Std Batch Quantity</label>
                      <input
                        type="number"
                        value={formData.standardBatchQuantity || 100}
                        onChange={e => setFormData({ ...formData, standardBatchQuantity: Number(e.target.value) })}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white focus:border-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">Lead Time (Days)</label>
                      <input
                        type="number"
                        value={formData.leadTime || 1}
                        onChange={e => setFormData({ ...formData, leadTime: Number(e.target.value) })}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white focus:border-indigo-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">Default Work Center</label>
                      <select
                        value={formData.defaultWorkCenterId || ''}
                        onChange={e => {
                          const selected = workCenters.find(w => w.id === e.target.value);
                          setFormData({ 
                            ...formData, 
                            defaultWorkCenterId: e.target.value,
                            defaultWorkCenterName: selected ? selected.name : ''
                          });
                        }}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white focus:border-indigo-500"
                      >
                        <option value="">Select Default Work Center...</option>
                        {workCenters.map(wc => (
                          <option key={wc.id} value={wc.id}>{wc.workCenterCode || wc.id} - {wc.name}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">Default Operation</label>
                      <select
                        value={formData.defaultOperationId || ''}
                        onChange={e => {
                          const selected = operations.find(o => o.id === e.target.value);
                          setFormData({ 
                            ...formData, 
                            defaultOperationId: e.target.value,
                            defaultOperationName: selected ? selected.name : ''
                          });
                        }}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white focus:border-indigo-500"
                      >
                        <option value="">Select Default Operation...</option>
                        {operations.map(op => (
                          <option key={op.id} value={op.id}>{op.code} - {op.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Quality Control Specs */}
                  <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-extrabold text-emerald-400 uppercase tracking-wider flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4" />
                        Quality Control Master Settings
                      </h4>

                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.qcRequired || false}
                          onChange={e => setFormData({ ...formData, qcRequired: e.target.checked })}
                          className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 bg-slate-900 border-slate-700"
                        />
                        <span className="text-xs font-bold text-white">QC Required for this Product</span>
                      </label>
                    </div>

                    {formData.qcRequired && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                        <div>
                          <label className="block text-xs font-bold text-slate-300 mb-1">Default QC Plan</label>
                          <select
                            value={formData.defaultQcPlanId || ''}
                            onChange={e => {
                              const plan = qcPlans.find(q => q.id === e.target.value);
                              setFormData({
                                ...formData,
                                defaultQcPlanId: e.target.value,
                                defaultQcPlanNo: plan ? plan.planNumber : ''
                              });
                            }}
                            className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-xs text-white focus:border-emerald-500"
                          >
                            <option value="">Select Associated Quality Control Plan...</option>
                            {qcPlans.map(qp => (
                              <option key={qp.id} value={qp.id}>{qp.planNumber} - {qp.name}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-300 mb-1">Inspection Stage</label>
                          <select
                            value={formData.inspectionType || 'In-Process'}
                            onChange={e => setFormData({ ...formData, inspectionType: e.target.value as any })}
                            className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-xs text-white focus:border-emerald-500"
                          >
                            <option value="Incoming">Incoming (Supplier QC)</option>
                            <option value="In-Process">In-Process (Production Line)</option>
                            <option value="Pre-Dispatch">Pre-Dispatch (Final Inspection)</option>
                            <option value="Final">Final Pass & Tagging</option>
                          </select>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 4: INVENTORY & COSTING */}
              {activeTab === 'inventory' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">Opening Stock</label>
                      <input
                        type="number"
                        value={formData.openingStock || 0}
                        onChange={e => setFormData({ ...formData, openingStock: Number(e.target.value) })}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white focus:border-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">Min Stock Level</label>
                      <input
                        type="number"
                        value={formData.minStock || 0}
                        onChange={e => setFormData({ ...formData, minStock: Number(e.target.value) })}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white focus:border-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">Max Stock Level</label>
                      <input
                        type="number"
                        value={formData.maxStock || 500}
                        onChange={e => setFormData({ ...formData, maxStock: Number(e.target.value) })}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white focus:border-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">Reorder Point</label>
                      <input
                        type="number"
                        value={formData.reorderLevel || 20}
                        onChange={e => setFormData({ ...formData, reorderLevel: Number(e.target.value) })}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white focus:border-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">Safety Stock</label>
                      <input
                        type="number"
                        value={formData.safetyStock || 10}
                        onChange={e => setFormData({ ...formData, safetyStock: Number(e.target.value) })}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white focus:border-indigo-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">Warehouse</label>
                      <input
                        type="text"
                        value={formData.warehouse || ''}
                        onChange={e => setFormData({ ...formData, warehouse: e.target.value })}
                        placeholder="e.g. Main Factory Warehouse A"
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white focus:border-indigo-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">Bin / Storage Location</label>
                      <input
                        type="text"
                        value={formData.storageLocation || ''}
                        onChange={e => setFormData({ ...formData, storageLocation: e.target.value })}
                        placeholder="e.g. Rack R-02, Shelf B"
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white focus:border-indigo-500"
                      />
                    </div>
                  </div>

                  {/* Costing Section */}
                  <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-3">
                    <h4 className="text-xs font-extrabold text-amber-400 uppercase tracking-wider flex items-center gap-2">
                      <DollarSign className="w-4 h-4 text-amber-400" />
                      Costing & Valuation Structure
                    </h4>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-1">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-300 mb-1">Standard Cost ($)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={formData.standardCost || 0}
                          onChange={e => setFormData({ ...formData, standardCost: Number(e.target.value) })}
                          className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-xs text-white font-mono focus:border-amber-500"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-300 mb-1">Purchase Cost ($)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={formData.purchaseCost || 0}
                          onChange={e => setFormData({ ...formData, purchaseCost: Number(e.target.value) })}
                          className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-xs text-white font-mono focus:border-amber-500"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-300 mb-1">Production Cost ($)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={formData.productionCost || 0}
                          onChange={e => setFormData({ ...formData, productionCost: Number(e.target.value) })}
                          className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-xs text-white font-mono focus:border-amber-500"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-300 mb-1">Selling Price ($)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={formData.sellingPrice || 0}
                          onChange={e => setFormData({ ...formData, sellingPrice: Number(e.target.value) })}
                          className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-xs text-white font-mono focus:border-amber-500"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Modal Footer Controls */}
              <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {activeTab !== 'basic' && (
                    <button
                      type="button"
                      onClick={() => {
                        if (activeTab === 'identification') setActiveTab('basic');
                        if (activeTab === 'manufacturing') setActiveTab('identification');
                        if (activeTab === 'inventory') setActiveTab('manufacturing');
                      }}
                      className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-lg"
                    >
                      Previous Tab
                    </button>
                  )}
                  {activeTab !== 'inventory' && (
                    <button
                      type="button"
                      onClick={() => {
                        if (activeTab === 'basic') setActiveTab('identification');
                        if (activeTab === 'identification') setActiveTab('manufacturing');
                        if (activeTab === 'manufacturing') setActiveTab('inventory');
                      }}
                      className="px-4 py-2 bg-indigo-900/60 hover:bg-indigo-800 text-indigo-200 text-xs font-semibold rounded-lg"
                    >
                      Next Tab →
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setIsAddEditModalOpen(false)}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white text-xs font-bold rounded-lg shadow-lg"
                  >
                    {editingProduct ? 'Save Changes' : 'Create Product Master'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PRODUCT DETAIL DRAWER / MODAL */}
      {viewingProduct && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-end p-0">
          <div className="bg-slate-900 border-l border-slate-800 w-full max-w-2xl h-full flex flex-col shadow-2xl overflow-hidden animate-in slide-in-from-right duration-200">
            {/* Drawer Header */}
            <div className="p-6 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center text-indigo-400">
                  <Package className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-indigo-400 bg-indigo-950 px-2 py-0.5 rounded border border-indigo-800">
                      {viewingProduct.productCode}
                    </span>
                    <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                      (viewingProduct.status || 'Active') === 'Active' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                    }`}>
                      {viewingProduct.status || (viewingProduct.isActive ? 'Active' : 'Inactive')}
                    </span>
                  </div>
                  <h2 className="text-lg font-black text-white mt-1">{viewingProduct.name}</h2>
                </div>
              </div>

              <button onClick={() => setViewingProduct(null)} className="text-slate-400 hover:text-white p-2">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Navigation Tabs */}
            <div className="flex border-b border-slate-800 bg-slate-950/40 px-6">
              {[
                { id: 'overview', label: 'Overview Specs' },
                { id: 'mfg_qc', label: 'Mfg & Quality' },
                { id: 'inventory', label: 'Stock & Pricing' },
                { id: 'related', label: `Related Records (${relatedCounts.productionOrders + relatedCounts.workOrders + relatedCounts.qcInspections})` },
              ].map(t => (
                <button
                  key={t.id}
                  onClick={() => setDetailTab(t.id as any)}
                  className={`px-4 py-3 text-xs font-bold border-b-2 transition ${
                    detailTab === t.id ? 'border-indigo-500 text-indigo-400 bg-slate-900' : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {detailTab === 'overview' && (
                <div className="space-y-4">
                  <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800 space-y-3">
                    <h4 className="text-xs font-extrabold text-indigo-400 uppercase tracking-wider">General Information</h4>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div><span className="text-slate-400">Type:</span> <span className="font-bold text-white">{viewingProduct.productType}</span></div>
                      <div><span className="text-slate-400">Category:</span> <span className="font-bold text-white">{viewingProduct.category}</span></div>
                      <div><span className="text-slate-400">Sub-Category:</span> <span className="font-bold text-white">{viewingProduct.subCategory || 'N/A'}</span></div>
                      <div><span className="text-slate-400">Brand / Make:</span> <span className="font-bold text-white">{viewingProduct.brand || 'N/A'}</span></div>
                      <div><span className="text-slate-400">Base UOM:</span> <span className="font-bold text-white">{viewingProduct.unit || viewingProduct.uom}</span></div>
                      <div><span className="text-slate-400">Alternate UOM:</span> <span className="font-bold text-white">{viewingProduct.alternateUom || 'None'}</span></div>
                    </div>
                  </div>

                  <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800 space-y-3">
                    <h4 className="text-xs font-extrabold text-indigo-400 uppercase tracking-wider">Identification Barcodes</h4>
                    <div className="grid grid-cols-3 gap-3 text-xs font-mono">
                      <div className="bg-slate-900 p-2.5 rounded border border-slate-800">
                        <div className="text-[10px] text-slate-500">SKU</div>
                        <div className="text-white font-bold">{viewingProduct.sku || 'N/A'}</div>
                      </div>
                      <div className="bg-slate-900 p-2.5 rounded border border-slate-800">
                        <div className="text-[10px] text-slate-500">Barcode / EAN</div>
                        <div className="text-white font-bold">{viewingProduct.barcode || 'N/A'}</div>
                      </div>
                      <div className="bg-slate-900 p-2.5 rounded border border-slate-800">
                        <div className="text-[10px] text-slate-500">HSN Code</div>
                        <div className="text-white font-bold">{viewingProduct.hsnCode || 'N/A'}</div>
                      </div>
                    </div>
                  </div>

                  {viewingProduct.description && (
                    <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800 space-y-1">
                      <h4 className="text-xs font-extrabold text-indigo-400 uppercase tracking-wider">Description</h4>
                      <p className="text-xs text-slate-300 leading-relaxed">{viewingProduct.description}</p>
                    </div>
                  )}
                </div>
              )}

              {detailTab === 'mfg_qc' && (
                <div className="space-y-4">
                  <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800 space-y-3">
                    <h4 className="text-xs font-extrabold text-indigo-400 uppercase tracking-wider">Manufacturing Parameters</h4>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div><span className="text-slate-400">Strategy:</span> <span className="font-bold text-white">{viewingProduct.manufacturingType}</span></div>
                      <div><span className="text-slate-400">Work Center:</span> <span className="font-bold text-white">{viewingProduct.defaultWorkCenterName || 'Default'}</span></div>
                      <div><span className="text-slate-400">Std Prod Time:</span> <span className="font-bold text-white">{viewingProduct.standardProductionTime || 0} mins</span></div>
                      <div><span className="text-slate-400">Batch Quantity:</span> <span className="font-bold text-white">{viewingProduct.standardBatchQuantity || 100} units</span></div>
                      <div><span className="text-slate-400">Lead Time:</span> <span className="font-bold text-white">{viewingProduct.leadTime || 1} Days</span></div>
                    </div>
                  </div>

                  <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800 space-y-3">
                    <h4 className="text-xs font-extrabold text-emerald-400 uppercase tracking-wider">Quality Assurance</h4>
                    <div className="flex items-center gap-3">
                      <span className={`px-2.5 py-1 rounded text-xs font-bold ${viewingProduct.qcRequired ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-slate-800 text-slate-400'}`}>
                        {viewingProduct.qcRequired ? 'QC Inspection Required' : 'No QC Inspection Required'}
                      </span>
                      {viewingProduct.qcRequired && (
                        <span className="text-xs text-slate-300">Stage: <strong>{viewingProduct.inspectionType || 'In-Process'}</strong></span>
                      )}
                    </div>
                    {viewingProduct.defaultQcPlanNo && (
                      <p className="text-xs text-slate-400">
                        Default QC Plan: <strong className="text-indigo-300 font-mono">{viewingProduct.defaultQcPlanNo}</strong>
                      </p>
                    )}
                  </div>
                </div>
              )}

              {detailTab === 'inventory' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-center">
                      <div className="text-[10px] text-slate-400">Opening Stock</div>
                      <div className="text-lg font-black text-white">{viewingProduct.openingStock || 0}</div>
                    </div>
                    <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-center">
                      <div className="text-[10px] text-slate-400">Min Stock</div>
                      <div className="text-lg font-black text-rose-400">{viewingProduct.minStock || 0}</div>
                    </div>
                    <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-center">
                      <div className="text-[10px] text-slate-400">Max Stock</div>
                      <div className="text-lg font-black text-emerald-400">{viewingProduct.maxStock || 0}</div>
                    </div>
                  </div>

                  <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800 space-y-3">
                    <h4 className="text-xs font-extrabold text-amber-400 uppercase tracking-wider">Financial Valuation</h4>
                    <div className="grid grid-cols-2 gap-3 text-xs font-mono">
                      <div><span className="text-slate-400">Standard Cost:</span> <span className="font-bold text-amber-300">${viewingProduct.standardCost?.toFixed(2) || '0.00'}</span></div>
                      <div><span className="text-slate-400">Purchase Cost:</span> <span className="font-bold text-amber-300">${viewingProduct.purchaseCost?.toFixed(2) || '0.00'}</span></div>
                      <div><span className="text-slate-400">Production Cost:</span> <span className="font-bold text-amber-300">${viewingProduct.productionCost?.toFixed(2) || '0.00'}</span></div>
                      <div><span className="text-slate-400">Selling Price:</span> <span className="font-bold text-emerald-400">${viewingProduct.sellingPrice?.toFixed(2) || '0.00'}</span></div>
                    </div>
                  </div>
                </div>
              )}

              {detailTab === 'related' && (
                <div className="space-y-3">
                  <p className="text-xs text-slate-400">Cross-module references using this Product Master item:</p>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => { setViewingProduct(null); onNavigate?.('mfg-production'); }}
                      className="p-4 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-xl text-left transition flex items-center justify-between"
                    >
                      <div>
                        <div className="text-xs font-bold text-white">Production Orders</div>
                        <div className="text-lg font-black text-amber-400">{relatedCounts.productionOrders}</div>
                      </div>
                      <ExternalLink className="w-4 h-4 text-slate-500" />
                    </button>

                    <button
                      onClick={() => { setViewingProduct(null); onNavigate?.('mfg-work-orders'); }}
                      className="p-4 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-xl text-left transition flex items-center justify-between"
                    >
                      <div>
                        <div className="text-xs font-bold text-white">Work Orders</div>
                        <div className="text-lg font-black text-blue-400">{relatedCounts.workOrders}</div>
                      </div>
                      <ExternalLink className="w-4 h-4 text-slate-500" />
                    </button>

                    <button
                      onClick={() => { setViewingProduct(null); onNavigate?.('mfg-qc'); }}
                      className="p-4 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-xl text-left transition flex items-center justify-between"
                    >
                      <div>
                        <div className="text-xs font-bold text-white">QC Inspections</div>
                        <div className="text-lg font-black text-emerald-400">{relatedCounts.qcInspections}</div>
                      </div>
                      <ExternalLink className="w-4 h-4 text-slate-500" />
                    </button>

                    <button
                      onClick={() => { setViewingProduct(null); onNavigate?.('mfg-traceability'); }}
                      className="p-4 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-xl text-left transition flex items-center justify-between"
                    >
                      <div>
                        <div className="text-xs font-bold text-white">Batches Tracked</div>
                        <div className="text-lg font-black text-purple-400">{relatedCounts.batches}</div>
                      </div>
                      <ExternalLink className="w-4 h-4 text-slate-500" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Drawer Footer */}
            <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between">
              <button
                onClick={() => {
                  const p = viewingProduct;
                  setViewingProduct(null);
                  handleOpenEditModal(p);
                }}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg transition"
              >
                Edit Product
              </button>
              <button
                onClick={() => setViewingProduct(null)}
                className="px-4 py-2 bg-slate-800 text-slate-300 text-xs font-semibold rounded-lg"
              >
                Close Drawer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BULK IMPORT MODAL */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                <Upload className="w-5 h-5 text-indigo-400" />
                Bulk Import Products
              </h3>
              <button onClick={() => setIsImportModalOpen(false)} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
            </div>

            <p className="text-xs text-slate-400">
              Paste JSON array or CSV text containing products (e.g. <code>productCode, name, category, productType, unit, standardCost</code>).
            </p>

            <textarea
              rows={8}
              value={importJsonText}
              onChange={e => setImportJsonText(e.target.value)}
              placeholder={`[
  {
    "productCode": "RM-ALU-9000",
    "name": "Aluminum Alloy Ingot 9000 Series",
    "category": "Metals",
    "productType": "Raw Material",
    "unit": "kg",
    "standardCost": 42.00,
    "batchTracking": true
  }
]`}
              className="w-full p-3 bg-slate-950 border border-slate-700 rounded-xl text-xs font-mono text-white focus:outline-none focus:border-indigo-500"
            />

            <div className="flex items-center justify-end gap-3 pt-2">
              <button onClick={() => setIsImportModalOpen(false)} className="px-4 py-2 bg-slate-800 text-slate-300 text-xs font-semibold rounded-lg">
                Cancel
              </button>
              <button
                onClick={handleBulkImport}
                disabled={importing || !importJsonText.trim()}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold rounded-lg transition"
              >
                {importing ? 'Importing...' : 'Start Import'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
