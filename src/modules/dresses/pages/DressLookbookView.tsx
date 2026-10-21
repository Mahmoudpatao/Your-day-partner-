import React, { useState, useMemo } from 'react';
import {
  Sparkles,
  Layers,
  Shirt,
  Search,
  Eye,
  Heart,
  ExternalLink,
  ChevronRight,
  ChevronLeft,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { dressV2Storage } from '../services/dressV2Storage';
import { dressStorage } from '../services/dressStorage';
import { useAuth } from '../../../context/AuthContext';
import { DressLookbookItem } from '../types/v2';
import { Dress } from '../types';

export const DressLookbookView: React.FC = () => {
  const { currentBusiness, currency } = useAuth();
  const dresses = dressStorage.getDresses(currentBusiness?.id);
  const lookbooks = useMemo(() => {
    return dressV2Storage.getLookbookItems(currentBusiness?.id);
  }, [currentBusiness?.id]);
  const accessories = dressV2Storage.getAtelierAccessories(currentBusiness?.id);

  const [selectedDressId, setSelectedDressId] = useState<string>(dresses[0]?.id || '');
  const [activeAngle, setActiveAngle] = useState<'front' | 'back' | 'side' | 'fabric'>('front');

  const selectedDress = dresses.find((d) => d.id === selectedDressId) || dresses[0];
  const lookbook = lookbooks.find((l) => l.dressId === selectedDress?.id) || lookbooks[0];

  const curatedAccessories = useMemo(() => {
    if (!lookbook) return [];
    return accessories.filter((a) => lookbook.curatedAccessoryIds.includes(a.id));
  }, [lookbook, accessories]);

  return (
    <div className="space-y-6 text-[#1E293B] font-['Cairo']">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#1E293B] tracking-tight">
            لوكبروك الكوتور وتنسيقات الأزياء (Haute Couture Bridal Lookbook)
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            عرض متعدد الزوايا لأفخم فساتين الأتيليه، تفاصيل الخامات والتطريز، وباقات الإكسسوارات المتطابقة
          </p>
        </div>
      </div>

      {/* Main Lookbook Stage */}
      {selectedDress ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Main Visual Carousel / Multi-angle Viewer */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E2E8F0] shadow-xs p-5 space-y-4">
            <div className="relative h-[480px] bg-slate-50 rounded-2xl overflow-hidden flex items-center justify-center">
              <img
                src={
                  activeAngle === 'front'
                    ? lookbook?.frontPhoto || selectedDress.coverImage
                    : activeAngle === 'back'
                    ? lookbook?.backPhoto || selectedDress.coverImage
                    : activeAngle === 'side'
                    ? lookbook?.sidePhoto || selectedDress.coverImage
                    : lookbook?.fabricPhoto || selectedDress.coverImage
                }
                alt={selectedDress.name}
                className="w-full h-full object-cover transition-opacity duration-300"
              />

              <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-xs px-3 py-1 rounded-full text-xs font-black text-[#582F8E] shadow-xs">
                {selectedDress.code}
              </div>

              <div className="absolute bottom-4 inset-x-4 flex justify-center gap-2">
                <button
                  onClick={() => setActiveAngle('front')}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all backdrop-blur-xs cursor-pointer ${
                    activeAngle === 'front'
                      ? 'bg-[#582F8E] text-white shadow-sm'
                      : 'bg-white/80 text-[#1E293B] hover:bg-white'
                  }`}
                >
                  الرؤية الأمامية (Front)
                </button>
                <button
                  onClick={() => setActiveAngle('back')}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all backdrop-blur-xs cursor-pointer ${
                    activeAngle === 'back'
                      ? 'bg-[#582F8E] text-white shadow-sm'
                      : 'bg-white/80 text-[#1E293B] hover:bg-white'
                  }`}
                >
                  الظهر والذيل (Back)
                </button>
                <button
                  onClick={() => setActiveAngle('side')}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all backdrop-blur-xs cursor-pointer ${
                    activeAngle === 'side'
                      ? 'bg-[#582F8E] text-white shadow-sm'
                      : 'bg-white/80 text-[#1E293B] hover:bg-white'
                  }`}
                >
                  الجانب (Side)
                </button>
                <button
                  onClick={() => setActiveAngle('fabric')}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all backdrop-blur-xs cursor-pointer ${
                    activeAngle === 'fabric'
                      ? 'bg-[#582F8E] text-white shadow-sm'
                      : 'bg-white/80 text-[#1E293B] hover:bg-white'
                  }`}
                >
                  الخامة والتطريز (Details)
                </button>
              </div>
            </div>

            {/* Thumbnail Strip */}
            <div className="flex gap-2 overflow-x-auto pb-1">
              {dresses.map((d) => (
                <button
                  key={d.id}
                  onClick={() => setSelectedDressId(d.id)}
                  className={`w-20 h-24 rounded-xl overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                    selectedDress.id === d.id ? 'border-[#582F8E] scale-105 shadow-xs' : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={d.coverImage} alt={d.name} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>

          {/* Right Column: Specifications & Styling Notes */}
          <div className="lg:col-span-5 space-y-5">
            <div className="p-6 bg-white rounded-2xl border border-[#E2E8F0] shadow-xs space-y-4">
              <div>
                <span className="text-xs font-bold text-[#582F8E] px-2.5 py-0.5 bg-purple-50 rounded-full">
                  {selectedDress.category.replace('_', ' ').toUpperCase()}
                </span>
                <h3 className="text-xl font-black text-[#1E293B] mt-1.5">{selectedDress.name}</h3>
                <p className="text-xs text-[#64748B] mt-0.5">توقيع المصمم: {selectedDress.designer}</p>
              </div>

              <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[#64748B]">سعر الإيجار:</span>
                  <span className="font-extrabold text-[#582F8E]">
                    {selectedDress.pricing.rentalPrice} {currency}
                  </span>
                </div>
                {selectedDress.pricing.salePrice && (
                  <div className="flex items-center justify-between">
                    <span className="text-[#64748B]">سعر البيع:</span>
                    <span className="font-bold text-[#1E293B]">
                      {selectedDress.pricing.salePrice} {currency}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-[#64748B]">التأمين المسترد:</span>
                  <span className="font-bold text-[#1E293B]">
                    {selectedDress.pricing.depositAmount} {currency}
                  </span>
                </div>
              </div>

              {lookbook?.stylingTips && (
                <div className="p-3.5 bg-purple-50/60 rounded-xl border border-purple-100 text-xs space-y-1">
                  <span className="font-bold text-[#582F8E] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    نصائح المنسقين وتوصيات تنسيق الإطلالة (Styling Tips):
                  </span>
                  <p className="text-[#1E293B] leading-relaxed text-[11px]">{lookbook.stylingTips}</p>
                </div>
              )}

              {/* Model Specs */}
              {lookbook?.modelHeight && (
                <div className="text-xs text-[#64748B] flex items-center justify-between p-2.5 bg-slate-50 rounded-xl">
                  <span>طول العارضة في الصورة: {lookbook.modelHeight}</span>
                  <span>المقاس المعروض: {lookbook.modelWearingSize}</span>
                </div>
              )}
            </div>

            {/* Curated Accessories Combinations */}
            {curatedAccessories.length > 0 && (
              <div className="p-5 bg-white rounded-2xl border border-[#E2E8F0] shadow-xs space-y-3">
                <h4 className="text-xs font-bold text-[#1E293B] flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-[#582F8E]" />
                  إكسسوارات مقترحة متناسقة تماماً مع هذا الفستان:
                </h4>

                <div className="space-y-2">
                  {curatedAccessories.map((acc) => (
                    <div
                      key={acc.id}
                      className="p-2.5 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-2.5">
                        <img
                          src={acc.photoUrl}
                          alt={acc.name}
                          className="w-10 h-10 object-cover rounded-lg border border-[#E2E8F0]"
                        />
                        <div>
                          <span className="font-bold text-[#1E293B] block">{acc.name}</span>
                          <span className="text-[10px] text-[#64748B]">{acc.code}</span>
                        </div>
                      </div>

                      <span className="font-bold text-[#582F8E]">
                        +{acc.rentalPrice} {currency}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="p-12 text-center bg-white rounded-2xl border border-[#E2E8F0] text-xs text-[#94A3B8]">
          لا توجد فساتين مسجلة في الكتالوج حالياً
        </div>
      )}
    </div>
  );
};
