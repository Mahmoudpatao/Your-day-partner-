import React, { useState } from 'react';
import { Search, ChevronLeft, ChevronRight, Inbox } from 'lucide-react';
import { Card } from './Card';
import { Button } from './Button';

export interface Column<T> {
  key: string;
  header: string;
  render?: (item: T) => React.ReactNode;
  width?: string;
  align?: 'left' | 'center' | 'right';
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  keyExtractor: (item: T) => string;
  searchPlaceholder?: string;
  onSearch?: (query: string) => void;
  searchFilter?: (item: T, query: string) => boolean;
  filterComponent?: React.ReactNode;
  actionComponent?: React.ReactNode;
  onRowClick?: (item: T) => void;
  itemsPerPage?: number;
  emptyMessage?: string;
  emptySubtext?: string;
  emptyAction?: {
    label: string;
    onClick: () => void;
  };
}

export function DataTable<T>({
  columns,
  data,
  keyExtractor,
  searchPlaceholder = 'بحث...',
  searchFilter,
  filterComponent,
  actionComponent,
  onRowClick,
  itemsPerPage = 8,
  emptyMessage = 'لا توجد بيانات متاحة',
  emptySubtext = 'لم يتم العثور على أي سجلات مطابقة للبحث أو التصفية الحالية',
  emptyAction,
}: DataTableProps<T>) {
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  // Filter data
  const filteredData = React.useMemo(() => {
    if (!searchQuery.trim() || !searchFilter) return data;
    return data.filter((item) => searchFilter(item, searchQuery.trim().toLowerCase()));
  }, [data, searchQuery, searchFilter]);

  // Pagination
  const totalPages = Math.ceil(filteredData.length / itemsPerPage) || 1;
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedData = filteredData.slice(startIndex, startIndex + itemsPerPage);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1);
  };

  return (
    <Card className="overflow-hidden">
      {/* Table Toolbar */}
      <div className="p-4 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3 bg-white">
        <div className="flex items-center gap-3 flex-1 min-w-[240px] max-w-md">
          {searchFilter && (
            <div className="relative w-full">
              <span className="absolute inset-y-0 start-0 flex items-center ps-3 text-[#94A3B8] pointer-events-none">
                <Search className="w-4 h-4" />
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={handleSearchChange}
                placeholder={searchPlaceholder}
                className="w-full bg-[#F5F5F5] hover:bg-[#F0F0F0] focus:bg-white text-xs text-[#1E293B] rounded-[10px] border border-[#E2E8F0] py-2 ps-9 pe-3 focus:outline-none focus:ring-2 focus:ring-[#582F8E]/30 focus:border-[#582F8E] transition-all"
              />
            </div>
          )}
          {filterComponent}
        </div>

        {actionComponent && <div className="flex items-center gap-2">{actionComponent}</div>}
      </div>

      {/* Table Content */}
      <div className="overflow-x-auto">
        <table className="w-full text-start border-collapse text-xs">
          <thead>
            <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC]">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`py-3.5 px-4 font-semibold text-[#64748B] text-start whitespace-nowrap ${
                    col.align === 'center'
                      ? 'text-center'
                      : col.align === 'right'
                      ? 'text-end'
                      : 'text-start'
                  }`}
                  style={{ width: col.width }}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1F5F9]">
            {paginatedData.length > 0 ? (
              paginatedData.map((item) => (
                <tr
                  key={keyExtractor(item)}
                  onClick={() => onRowClick && onRowClick(item)}
                  className={`hover:bg-[#F8FAFC]/80 transition-colors ${
                    onRowClick ? 'cursor-pointer' : ''
                  }`}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`py-3.5 px-4 text-[#1E293B] whitespace-nowrap align-middle ${
                        col.align === 'center'
                          ? 'text-center'
                          : col.align === 'right'
                          ? 'text-end'
                          : 'text-start'
                      }`}
                    >
                      {col.render
                        ? col.render(item)
                        : (item as Record<string, any>)[col.key] ?? '—'}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={columns.length} className="py-12 text-center">
                  <div className="flex flex-col items-center justify-center text-center max-w-sm mx-auto">
                    <div className="w-12 h-12 rounded-full bg-[#F3EAFA] text-[#582F8E] flex items-center justify-center mb-3">
                      <Inbox className="w-6 h-6" />
                    </div>
                    <h4 className="text-sm font-bold text-[#1E293B] mb-1">{emptyMessage}</h4>
                    <p className="text-xs text-[#64748B] mb-4">{emptySubtext}</p>
                    {emptyAction && (
                      <Button size="sm" variant="soft" onClick={emptyAction.onClick}>
                        {emptyAction.label}
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {filteredData.length > 0 && (
        <div className="p-3.5 px-4 border-t border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between text-xs text-[#64748B]">
          <div>
            عرض{' '}
            <span className="font-semibold text-[#1E293B]">
              {startIndex + 1} - {Math.min(startIndex + itemsPerPage, filteredData.length)}
            </span>{' '}
            من إجمالي{' '}
            <span className="font-semibold text-[#1E293B]">{filteredData.length}</span> سجل
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
              disabled={currentPage === 1}
              className="p-1.5 rounded-lg border border-[#E2E8F0] bg-white text-[#1E293B] hover:bg-[#F1F5F9] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight className="w-4 h-4 rtl:rotate-180" />
            </button>
            <span className="px-2 font-medium">
              {currentPage} / {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded-lg border border-[#E2E8F0] bg-white text-[#1E293B] hover:bg-[#F1F5F9] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
            </button>
          </div>
        </div>
      )}
    </Card>
  );
}
