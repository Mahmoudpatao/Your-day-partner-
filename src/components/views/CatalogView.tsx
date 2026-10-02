import React, { useState } from 'react';
import {
  Sparkles,
  Package,
  Plus,
  Tag,
  CheckCircle,
  Clock,
  Layers,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { storage } from '../../services/storage';
import { Service, Product } from '../../types';
import { DataTable, Column } from '../common/DataTable';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import { Input, Select, Textarea } from '../common/FormInputs';
import { Tabs } from '../common/Tabs';

export const CatalogView: React.FC = () => {
  const { currentBusiness, currency, hasPermission } = useAuth();
  const { t } = useLanguage();

  const [activeTab, setActiveTab] = useState<'services' | 'products'>('services');
  const [services, setServices] = useState<Service[]>(() =>
    storage.getServices(currentBusiness?.id)
  );
  const [products, setProducts] = useState<Product[]>(() =>
    storage.getProducts(currentBusiness?.id)
  );

  const [isAddServiceModalOpen, setIsAddServiceModalOpen] = useState(false);
  const [isAddProductModalOpen, setIsAddProductModalOpen] = useState(false);

  // New Service state
  const [newServiceName, setNewServiceName] = useState('');
  const [newServiceCategory, setNewServiceCategory] = useState('');
  const [newServicePrice, setNewServicePrice] = useState('');
  const [newServiceDuration, setNewServiceDuration] = useState('120');
  const [newServiceDesc, setNewServiceDesc] = useState('');

  // New Product state
  const [newProductSku, setNewProductSku] = useState('');
  const [newProductName, setNewProductName] = useState('');
  const [newProductCategory, setNewProductCategory] = useState('');
  const [newProductRentalPrice, setNewProductRentalPrice] = useState('');
  const [newProductSalePrice, setNewProductSalePrice] = useState('');
  const [newProductQuantity, setNewProductQuantity] = useState('1');

  const reloadData = () => {
    setServices(storage.getServices(currentBusiness?.id));
    setProducts(storage.getProducts(currentBusiness?.id));
  };

  const handleAddService = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newServiceName || !newServicePrice) return;

    const newService: Service = {
      id: 'srv_' + Date.now(),
      businessId: currentBusiness?.id || 'biz_hall_1',
      name: newServiceName,
      category: newServiceCategory || 'باقات زفاف',
      durationMinutes: parseInt(newServiceDuration, 10) || 120,
      price: parseFloat(newServicePrice) || 0,
      description: newServiceDesc,
      isAvailable: true,
      businessType: currentBusiness?.type || 'wedding_hall',
    };

    storage.saveService(newService);
    setIsAddServiceModalOpen(false);
    setNewServiceName('');
    setNewServiceCategory('');
    setNewServicePrice('');
    setNewServiceDesc('');
    reloadData();
  };

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProductName) return;

    const newProduct: Product = {
      id: 'prd_' + Date.now(),
      businessId: currentBusiness?.id || 'biz_hall_1',
      sku: newProductSku || `SKU-${Date.now().toString().slice(-4)}`,
      name: newProductName,
      category: newProductCategory || 'عام',
      costPrice: 0,
      rentalPrice: parseFloat(newProductRentalPrice) || undefined,
      salePrice: parseFloat(newProductSalePrice) || undefined,
      stockQuantity: parseInt(newProductQuantity, 10) || 1,
      availableQuantity: parseInt(newProductQuantity, 10) || 1,
      condition: 'new',
      status: 'available',
      businessType: currentBusiness?.type || 'wedding_hall',
    };

    storage.saveProduct(newProduct);
    setIsAddProductModalOpen(false);
    setNewProductSku('');
    setNewProductName('');
    setNewProductCategory('');
    setNewProductRentalPrice('');
    setNewProductSalePrice('');
    setNewProductQuantity('1');
    reloadData();
  };

  const serviceColumns: Column<Service>[] = [
    {
      key: 'name',
      header: 'اسم الخدمة / الباقة',
      render: (s) => (
        <div>
          <span className="font-bold text-[#1E293B] block">{s.name}</span>
          <span className="text-[11px] text-[#64748B] block truncate max-w-xs">{s.description}</span>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'التصنيف',
      render: (s) => <span className="text-xs text-[#475569]">{s.category}</span>,
    },
    {
      key: 'durationMinutes',
      header: 'المدة التقديرية',
      render: (s) => (
        <span className="text-xs text-[#64748B] flex items-center gap-1">
          <Clock className="w-3.5 h-3.5 text-[#582F8E]" />
          {s.durationMinutes ? `${s.durationMinutes} دقيقة` : 'طوال الحفل'}
        </span>
      ),
    },
    {
      key: 'price',
      header: 'السعر (شامل الضريبة)',
      render: (s) => (
        <span className="font-bold text-[#582F8E] text-xs">
          {s.price.toLocaleString()} {currency}
        </span>
      ),
    },
    {
      key: 'isAvailable',
      header: 'حالة التوفر',
      render: (s) => (
        <span
          className={`inline-flex items-center gap-1 text-xs font-semibold ${
            s.isAvailable ? 'text-emerald-700' : 'text-slate-500'
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              s.isAvailable ? 'bg-emerald-500' : 'bg-slate-400'
            }`}
          />
          {s.isAvailable ? 'متاح للحجز' : 'غير متوفر'}
        </span>
      ),
    },
  ];

  const productColumns: Column<Product>[] = [
    {
      key: 'name',
      header: 'اسم المنتج / القطعة',
      render: (p) => (
        <div>
          <span className="font-bold text-[#1E293B] block">{p.name}</span>
          <span className="font-mono text-[10px] text-[#94A3B8]">{p.sku}</span>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'التصنيف',
      render: (p) => <span className="text-xs text-[#475569]">{p.category}</span>,
    },
    {
      key: 'rentalPrice',
      header: 'سعر الإيجار',
      render: (p) => (
        <span className="font-semibold text-xs text-[#1E293B]">
          {p.rentalPrice ? `${p.rentalPrice.toLocaleString()} ${currency}` : '—'}
        </span>
      ),
    },
    {
      key: 'salePrice',
      header: 'سعر البيع',
      render: (p) => (
        <span className="font-semibold text-xs text-[#1E293B]">
          {p.salePrice ? `${p.salePrice.toLocaleString()} ${currency}` : '—'}
        </span>
      ),
    },
    {
      key: 'stock',
      header: 'المخزون المتوفر',
      render: (p) => (
        <span className="font-mono font-bold text-xs text-[#582F8E]">
          {p.availableQuantity} / {p.stockQuantity}
        </span>
      ),
    },
    {
      key: 'condition',
      header: 'الحالة',
      render: (p) => (
        <span className="text-xs text-emerald-700 font-medium">ممتاز / جديد</span>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#1E293B]">{t('nav.services')}</h2>
          <p className="text-xs text-[#64748B]">
            كتالوج الخدمات، باقات المناسبات، ومخزون المنتجات التابع لـ {currentBusiness?.name}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {activeTab === 'services' ? (
            <Button
              variant="primary"
              icon={<Plus className="w-4 h-4" />}
              onClick={() => setIsAddServiceModalOpen(true)}
            >
              إضافة خدمة / باقة جديدة
            </Button>
          ) : (
            <Button
              variant="primary"
              icon={<Plus className="w-4 h-4" />}
              onClick={() => setIsAddProductModalOpen(true)}
            >
              إضافة منتج إلى المخزون
            </Button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <Tabs
        tabs={[
          {
            id: 'services',
            label: 'الخدمات والباقات',
            count: services.length,
            icon: <Sparkles className="w-3.5 h-3.5" />,
          },
          {
            id: 'products',
            label: 'المنتجات والمخزون',
            count: products.length,
            icon: <Package className="w-3.5 h-3.5" />,
          },
        ]}
        activeTab={activeTab}
        onChange={(id) => setActiveTab(id as 'services' | 'products')}
      />

      {/* Content */}
      {activeTab === 'services' ? (
        <DataTable
          columns={serviceColumns}
          data={services}
          keyExtractor={(s) => s.id}
          searchPlaceholder="البحث في الخدمات..."
          searchFilter={(s, q) =>
            s.name.toLowerCase().includes(q) || s.category.toLowerCase().includes(q)
          }
          emptyMessage="لا توجد خدمات مضافة بعد"
          emptySubtext="قم بإضافة باقات وخدمات الزفاف لتسهيل إدراجها بالحجوزات"
          emptyAction={{
            label: 'إضافة خدمة جديدة',
            onClick: () => setIsAddServiceModalOpen(true),
          }}
        />
      ) : (
        <DataTable
          columns={productColumns}
          data={products}
          keyExtractor={(p) => p.id}
          searchPlaceholder="البحث في المنتجات والمخزون..."
          searchFilter={(p, q) =>
            p.name.toLowerCase().includes(q) ||
            p.sku.toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q)
          }
          emptyMessage="لا توجد منتجات في المخزون"
          emptySubtext="أضف فساتين، أطقم، أو إكسسوارات زفاف لمتابعة التأجير والمبيعات"
          emptyAction={{
            label: 'إضافة منتج',
            onClick: () => setIsAddProductModalOpen(true),
          }}
        />
      )}

      {/* Add Service Modal */}
      <Modal
        isOpen={isAddServiceModalOpen}
        onClose={() => setIsAddServiceModalOpen(false)}
        title="إضافة خدمة / باقة جديدة"
        subtitle={`إضافة إلى كتالوج ${currentBusiness?.name}`}
      >
        <form onSubmit={handleAddService} className="space-y-4">
          <Input
            label="اسم الخدمة أو الباقة *"
            required
            value={newServiceName}
            onChange={(e) => setNewServiceName(e.target.value)}
            placeholder="مثال: باقة كوشة المسرح الماسية"
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="التصنيف"
              value={newServiceCategory}
              onChange={(e) => setNewServiceCategory(e.target.value)}
              placeholder="مثال: ديكور ومسرح"
            />
            <Input
              label={`السعر (${currency}) *`}
              type="number"
              required
              value={newServicePrice}
              onChange={(e) => setNewServicePrice(e.target.value)}
              placeholder="15000"
            />
          </div>
          <Input
            label="المدة التقديرية بالدقائق"
            type="number"
            value={newServiceDuration}
            onChange={(e) => setNewServiceDuration(e.target.value)}
          />
          <Textarea
            label="وصف تفصيلي للخدمة"
            value={newServiceDesc}
            onChange={(e) => setNewServiceDesc(e.target.value)}
            placeholder="التجهيزات المشمولة، اشتراطات التنفيذ..."
          />
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsAddServiceModalOpen(false)}
            >
              إلغاء
            </Button>
            <Button type="submit" variant="primary">
              حفظ الخدمة
            </Button>
          </div>
        </form>
      </Modal>

      {/* Add Product Modal */}
      <Modal
        isOpen={isAddProductModalOpen}
        onClose={() => setIsAddProductModalOpen(false)}
        title="إضافة منتج للمخزون"
        subtitle={`تسجيل صنف جديد في مستودع ${currentBusiness?.name}`}
      >
        <form onSubmit={handleAddProduct} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="اسم المنتج / القطعة *"
              required
              value={newProductName}
              onChange={(e) => setNewProductName(e.target.value)}
              placeholder="مثال: تاج الملكة فيكتوريا"
            />
            <Input
              label="رمز الصنف (SKU)"
              value={newProductSku}
              onChange={(e) => setNewProductSku(e.target.value)}
              placeholder="AC-TIARA-02"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Input
              label="التصنيف"
              value={newProductCategory}
              onChange={(e) => setNewProductCategory(e.target.value)}
              placeholder="تيجان ملكية"
            />
            <Input
              label={`سعر الإيجار (${currency})`}
              type="number"
              value={newProductRentalPrice}
              onChange={(e) => setNewProductRentalPrice(e.target.value)}
            />
            <Input
              label={`سعر البيع (${currency})`}
              type="number"
              value={newProductSalePrice}
              onChange={(e) => setNewProductSalePrice(e.target.value)}
            />
          </div>
          <Input
            label="الكمية المتوفرة بالمستودع"
            type="number"
            value={newProductQuantity}
            onChange={(e) => setNewProductQuantity(e.target.value)}
          />
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsAddProductModalOpen(false)}
            >
              إلغاء
            </Button>
            <Button type="submit" variant="primary">
              إضافة للمخزون
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
