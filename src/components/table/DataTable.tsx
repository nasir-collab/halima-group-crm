import React, { useMemo, useState } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  flexRender,
  ColumnDef,
  SortingState,
  VisibilityState,
} from '@tanstack/react-table';
import {
  Search,
  Download,
  Printer,
  RefreshCw,
  Columns3,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
} from 'lucide-react';
import { exportToCSV, exportToExcel, exportToPDF, ExportColumn } from '@/utils/exportUtils';
import { EmptyState, TableSkeleton } from '@/components/ui/Primitives';

interface DataTableProps<T> {
  title: string;
  data: T[];
  columns: ColumnDef<T, unknown>[];
  exportColumns?: ExportColumn<T>[];
  searchPlaceholder?: string;
  searchKeys?: (keyof T)[];
  statusFilterKey?: keyof T;
  statusOptions?: string[];
  loading?: boolean;
  onRefresh?: () => void;
  bulkActions?: { label: string; onClick: (selected: T[]) => void }[];
  extraFilters?: React.ReactNode;
}

export function DataTable<T extends { id?: string }>({
  title,
  data,
  columns,
  exportColumns,
  searchPlaceholder = 'Search records...',
  searchKeys,
  statusFilterKey,
  statusOptions,
  loading = false,
  onRefresh,
  bulkActions,
  extraFilters,
}: DataTableProps<T>) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({});
  const [showColMenu, setShowColMenu] = useState(false);

  const filteredData = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.filter((row) => {
      if (statusFilter !== 'ALL' && statusFilterKey) {
        if (String(row[statusFilterKey] ?? '') !== statusFilter) return false;
      }
      if (!q) return true;
      if (searchKeys && searchKeys.length > 0) {
        return searchKeys.some((k) => String(row[k] ?? '').toLowerCase().includes(q));
      }
      return JSON.stringify(row).toLowerCase().includes(q);
    });
  }, [data, search, statusFilter, statusFilterKey, searchKeys]);

  const tableCols = useMemo<ColumnDef<T, unknown>[]>(() => {
    if (!bulkActions || bulkActions.length === 0) return columns;
    const selectCol: ColumnDef<T, unknown> = {
      id: '_select',
      header: ({ table }) => (
        <input
          type="checkbox"
          className="rounded border-slate-300 text-brand focus:ring-brand"
          checked={table.getIsAllPageRowsSelected()}
          onChange={table.getToggleAllPageRowsSelectedHandler()}
        />
      ),
      cell: ({ row }) => (
        <input
          type="checkbox"
          className="rounded border-slate-300 text-brand focus:ring-brand"
          checked={row.getIsSelected()}
          onChange={row.getToggleSelectedHandler()}
        />
      ),
    };
    return [selectCol, ...columns];
  }, [columns, bulkActions]);

  const table = useReactTable({
    data: filteredData,
    columns: tableCols,
    state: { sorting, columnVisibility, rowSelection },
    onSortingChange: setSorting,
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 10 } },
  });

  const selectedRows = table.getSelectedRowModel().rows.map((r) => r.original);

  const fallbackExportCols: ExportColumn<T>[] =
    exportColumns ||
    columns
      .filter((c) => 'accessorKey' in c && typeof c.accessorKey === 'string')
      .map((c) => {
        const key = (c as { accessorKey: string }).accessorKey as keyof T;
        return {
          header: typeof c.header === 'string' ? c.header : String(key),
          accessor: (row: T) => String(row[key] ?? ''),
        };
      });

  return (
    <div className="bg-white dark:bg-slate-900 rounded-[14px] border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
      {/* Toolbar */}
      <div className="p-3.5 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
          <div className="relative flex-1 max-w-xs">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
            />
          </div>

          {statusOptions && statusFilterKey && (
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="text-xs px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-brand"
            >
              <option value="ALL">All Statuses</option>
              {statusOptions.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          )}
          {extraFilters}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {bulkActions && selectedRows.length > 0 && (
            <div className="flex items-center gap-1 mr-1 bg-brand-light px-2 py-1 rounded-lg border border-brand/20">
              <span className="text-[11px] font-semibold text-brand">{selectedRows.length} selected</span>
              {bulkActions.map((ba) => (
                <button
                  key={ba.label}
                  onClick={() => ba.onClick(selectedRows)}
                  className="text-[11px] font-semibold bg-brand text-white px-2 py-0.5 rounded hover:bg-brand-dark"
                >
                  {ba.label}
                </button>
              ))}
            </div>
          )}

          <div className="relative">
            <button
              onClick={() => setShowColMenu((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100"
              title="Toggle Columns"
            >
              <Columns3 className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Columns</span>
            </button>
            {showColMenu && (
              <div className="absolute right-0 mt-1 w-48 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg p-2 z-30">
                {table.getAllLeafColumns().map((col) => {
                  if (col.id === '_select' || col.id === 'actions') return null;
                  return (
                    <label key={col.id} className="flex items-center gap-2 px-2 py-1 text-xs cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800 rounded">
                      <input
                        type="checkbox"
                        checked={col.getIsVisible()}
                        onChange={col.getToggleVisibilityHandler()}
                      />
                      <span className="truncate">{typeof col.columnDef.header === 'string' ? col.columnDef.header : col.id}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          <button
            onClick={() => exportToCSV(title.toLowerCase().replace(/\s+/g, '-'), filteredData, fallbackExportCols)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
          <button
            onClick={() => exportToExcel(title.toLowerCase().replace(/\s+/g, '-'), title, filteredData, fallbackExportCols)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100"
          >
            <Download className="w-3.5 h-3.5 text-emerald-600" />
            <span>Excel</span>
          </button>
          <button
            onClick={() => exportToPDF(title, title.toLowerCase().replace(/\s+/g, '-'), filteredData, fallbackExportCols)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100"
          >
            <Download className="w-3.5 h-3.5 text-brand" />
            <span>PDF</span>
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100"
          >
            <Printer className="w-3.5 h-3.5" />
          </button>
          {onRefresh && (
            <button
              onClick={onRefresh}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100"
              title="Refresh"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <TableSkeleton />
      ) : filteredData.length === 0 ? (
        <EmptyState
          title={`No ${title.toLowerCase()} found`}
          description="Try clearing your search query or adjusting the status filter."
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              {table.getHeaderGroups().map((hg) => (
                <tr key={hg.id} className="bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800">
                  {hg.headers.map((header) => (
                    <th
                      key={header.id}
                      onClick={header.column.getCanSort() ? header.column.getToggleSortingHandler() : undefined}
                      className="px-3.5 py-2.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 whitespace-nowrap select-none cursor-pointer"
                    >
                      <div className="inline-flex items-center gap-1">
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {header.column.getCanSort() && header.id !== '_select' && header.id !== 'actions' && (
                          <ArrowUpDown className="w-3 h-3 opacity-40" />
                        )}
                      </div>
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-3.5 py-2.5 text-slate-700 dark:text-slate-200 whitespace-nowrap">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      <div className="px-4 py-2.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <div className="flex items-center gap-2">
          <span>
            Showing <strong>{table.getRowModel().rows.length}</strong> of <strong>{filteredData.length.toLocaleString()}</strong> records
          </span>
          <select
            value={table.getState().pagination.pageSize}
            onChange={(e) => {
              const v = Number(e.target.value);
              table.setPageSize(v === -1 ? Math.max(10, filteredData.length) : v);
            }}
            className="px-2 py-1 border border-slate-200 dark:border-slate-700 rounded bg-white dark:bg-slate-800 text-xs"
          >
            {[10, 25, 50, 100].map((s) => (
              <option key={s} value={s}>
                {s} / page
              </option>
            ))}
            <option value={-1}>All</option>
          </select>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            className="p-1.5 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-50"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <span className="px-2 font-medium">
            Page {table.getState().pagination.pageIndex + 1} of {Math.max(1, table.getPageCount())}
          </span>
          <button
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            className="p-1.5 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-50"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
