import React, { useMemo, useState } from 'react';
import { BD_DIVISIONS, BD_DISTRICTS, BD_WAREHOUSES } from '@/data/bdLocations';
import { Distributor, Retailer, Salesperson } from '@/types';
import { Card, StatusBadge } from '@/components/ui/Primitives';
import { formatCompactBDT, formatBDT } from '@/utils/formatters';
import { MapPin, Building2, Store, Warehouse as WarehouseIcon, Users } from 'lucide-react';

interface BangladeshMapProps {
  distributors: Distributor[];
  retailers: Retailer[];
  salespersons: Salesperson[];
}

// Bounds for Bangladesh lat/lng projection onto SVG (0..500 x 0..620)
const MIN_LAT = 20.6;
const MAX_LAT = 26.6;
const MIN_LNG = 88.0;
const MAX_LNG = 92.7;

function project(lat: number, lng: number) {
  const x = ((lng - MIN_LNG) / (MAX_LNG - MIN_LNG)) * 420 + 40;
  const y = ((MAX_LAT - lat) / (MAX_LAT - MIN_LAT)) * 540 + 35;
  return { x, y };
}

export function BangladeshMap({ distributors, retailers, salespersons }: BangladeshMapProps) {
  const [divisionFilter, setDivisionFilter] = useState('ALL');
  const [districtFilter, setDistrictFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [perfFilter, setPerfFilter] = useState('ALL');
  const [layerMode, setLayerMode] = useState<'ALL' | 'DISTRIBUTORS' | 'RETAILERS' | 'WAREHOUSES'>('ALL');
  const [selectedPin, setSelectedPin] = useState<{
    type: 'Distributor' | 'Retailer' | 'Warehouse';
    title: string;
    subtitle: string;
    phone: string;
    metricLabel: string;
    metricValue: string;
    status: string;
    extra: string;
  } | null>(null);

  const filteredDists = useMemo(() => {
    return distributors
      .filter((d) => (divisionFilter === 'ALL' ? true : d.divisionId === divisionFilter))
      .filter((d) => (districtFilter === 'ALL' ? true : d.districtId === districtFilter))
      .filter((d) => (statusFilter === 'ALL' ? true : d.status === statusFilter))
      .filter((d) => {
        if (perfFilter === 'HIGH') return d.achievedSales >= d.monthlyTarget * 0.85;
        if (perfFilter === 'LOW') return d.achievedSales < d.monthlyTarget * 0.6;
        return true;
      })
      .slice(0, 100);
  }, [distributors, divisionFilter, districtFilter, statusFilter, perfFilter]);

  const filteredRetailers = useMemo(() => {
    return retailers
      .filter((r) => (divisionFilter === 'ALL' ? true : r.divisionId === divisionFilter))
      .filter((r) => (districtFilter === 'ALL' ? true : r.districtId === districtFilter))
      .filter((r) => (statusFilter === 'ALL' ? true : r.status === statusFilter))
      .slice(0, 120);
  }, [retailers, divisionFilter, districtFilter, statusFilter]);

  const divisionStats = useMemo(() => {
    return BD_DIVISIONS.map((div) => {
      const divDists = distributors.filter((d) => d.divisionId === div.id && d.status === 'Active');
      const divRets = retailers.filter((r) => r.divisionId === div.id && r.status === 'Active');
      const sales = divDists.reduce((s, d) => s + d.achievedSales, 0);
      return { ...div, distCount: divDists.length, retCount: divRets.length, sales };
    });
  }, [distributors, retailers]);

  const districtsInDiv = useMemo(
    () => (divisionFilter === 'ALL' ? BD_DISTRICTS : BD_DISTRICTS.filter((d) => d.divisionId === divisionFilter)),
    [divisionFilter]
  );

  return (
    <Card className="p-4 sm:p-5">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 mb-4">
        <div>
          <h3 className="text-sm font-bold text-[#172033] dark:text-white flex items-center gap-2">
            <MapPin className="w-4 h-4 text-brand" /> Bangladesh Nationwide Territory & Distribution Map
          </h3>
          <p className="text-xs text-slate-500">
            Interactive network across 8 Divisions, 30 Districts, 5 Depots, 100 Distributors & 1,500 Retailers (click any marker)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={divisionFilter}
            onChange={(e) => {
              setDivisionFilter(e.target.value);
              setDistrictFilter('ALL');
            }}
            className="px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800"
          >
            <option value="ALL">All 8 Divisions</option>
            {BD_DIVISIONS.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} Division
              </option>
            ))}
          </select>

          <select
            value={districtFilter}
            onChange={(e) => setDistrictFilter(e.target.value)}
            className="px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800"
          >
            <option value="ALL">All Districts</option>
            {districtsInDiv.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800"
          >
            <option value="ALL">Active & Pending</option>
            <option value="Active">Active Only</option>
            <option value="Pending">Pending Only</option>
          </select>

          <select
            value={perfFilter}
            onChange={(e) => setPerfFilter(e.target.value)}
            className="px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800"
          >
            <option value="ALL">All Performance</option>
            <option value="HIGH">High Achievers (≥85%)</option>
            <option value="LOW">Needs Focus (&lt;60%)</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Bundled SVG Interactive Bangladesh Geo-Map */}
        <div className="lg:col-span-7 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 p-3 relative">
          <div className="flex flex-wrap items-center gap-1.5 mb-2">
            {(['ALL', 'DISTRIBUTORS', 'RETAILERS', 'WAREHOUSES'] as const).map((m) => (
              <button
                key={m}
                onClick={() => setLayerMode(m)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                  layerMode === m ? 'bg-brand text-white' : 'bg-white dark:bg-slate-900 text-slate-600 border border-slate-200 dark:border-slate-700'
                }`}
              >
                {m === 'ALL' ? 'All Layers' : m}
              </button>
            ))}
          </div>

          <svg viewBox="0 0 500 610" className="w-full h-[420px] select-none">
            {/* Subtle Bangladesh stylized boundary polygon */}
            <path
              d="M 110 45 L 185 38 L 235 80 L 320 115 L 405 110 L 445 145 L 395 190 L 345 205 L 350 285 L 385 340 L 410 420 L 435 520 L 415 565 L 380 510 L 355 415 L 295 390 L 250 475 L 180 480 L 125 450 L 135 350 L 105 265 L 70 190 L 85 100 Z"
              fill="#FFFFFF"
              stroke="#CBD5E1"
              strokeWidth="2.5"
              className="dark:fill-slate-900 dark:stroke-slate-700"
            />

            {/* Division Labels & Territory Bubbles */}
            {divisionStats.map((div) => {
              const p = project(div.lat, div.lng);
              return (
                <g key={div.id}>
                  <circle cx={p.x} cy={p.y} r={28} fill="#ED1C24" fillOpacity={0.07} stroke="#ED1C24" strokeOpacity={0.2} strokeDasharray="3 3" />
                  <text x={p.x} y={p.y - 12} textAnchor="middle" className="text-[10px] font-bold fill-slate-500">
                    {div.name}
                  </text>
                </g>
              );
            })}

            {/* Retailers (Blue tiny dots) */}
            {(layerMode === 'ALL' || layerMode === 'RETAILERS') &&
              filteredRetailers.map((r) => {
                const p = project(r.lat, r.lng);
                return (
                  <circle
                    key={r.id}
                    cx={p.x}
                    cy={p.y}
                    r={3}
                    fill="#2563EB"
                    fillOpacity={0.65}
                    className="cursor-pointer hover:r-5"
                    onClick={() =>
                      setSelectedPin({
                        type: 'Retailer',
                        title: r.shopName,
                        subtitle: `${r.retailerCode} • ${r.shopCategory}`,
                        phone: r.phone,
                        metricLabel: 'Monthly Estimate',
                        metricValue: formatBDT(r.monthlyPurchaseEstimate),
                        status: r.status,
                        extra: `Loyalty: ${r.loyaltyPoints} pts | Address: ${r.address}`,
                      })
                    }
                  />
                );
              })}

            {/* Distributors (Brand Red circles) */}
            {(layerMode === 'ALL' || layerMode === 'DISTRIBUTORS') &&
              filteredDists.map((d) => {
                const p = project(d.lat, d.lng);
                const sp = salespersons.find((s) => s.id === d.salesRepId);
                return (
                  <circle
                    key={d.id}
                    cx={p.x}
                    cy={p.y}
                    r={5.5}
                    fill={d.status === 'Active' ? '#ED1C24' : '#F59E0B'}
                    stroke="#FFFFFF"
                    strokeWidth={1.5}
                    className="cursor-pointer"
                    onClick={() =>
                      setSelectedPin({
                        type: 'Distributor',
                        title: d.businessName,
                        subtitle: `${d.distributorCode} • Owner: ${d.ownerName}`,
                        phone: d.mobile,
                        metricLabel: 'Achieved Sales / Target',
                        metricValue: `${formatCompactBDT(d.achievedSales)} / ${formatCompactBDT(d.monthlyTarget)}`,
                        status: d.status,
                        extra: `Retailers Mapped: ${d.retailerCount} | Rep: ${sp?.name || 'Assigned'}`,
                      })
                    }
                  />
                );
              })}

            {/* Warehouses (Emerald diamonds/squares) */}
            {(layerMode === 'ALL' || layerMode === 'WAREHOUSES') &&
              BD_WAREHOUSES.map((w) => {
                const dist = BD_DISTRICTS.find((d) => d.id === w.districtId) || BD_DISTRICTS[0];
                const p = project(dist.lat, dist.lng);
                return (
                  <rect
                    key={w.id}
                    x={p.x - 6}
                    y={p.y - 6}
                    width={12}
                    height={12}
                    rx={2.5}
                    fill="#16A34A"
                    stroke="#FFFFFF"
                    strokeWidth={1.5}
                    className="cursor-pointer"
                    onClick={() =>
                      setSelectedPin({
                        type: 'Warehouse',
                        title: w.name,
                        subtitle: `${w.code} • Manager: ${w.managerName}`,
                        phone: '+880 1700-001000',
                        metricLabel: 'Storage Capacity',
                        metricValue: `${w.capacityUnits.toLocaleString()} units`,
                        status: w.status,
                        extra: w.address,
                      })
                    }
                  />
                );
              })}
          </svg>

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-600 dark:text-slate-300 mt-1 px-2">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#ED1C24] inline-block" /> Active Distributor
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-amber-500 inline-block" /> Pending Distributor
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-600 inline-block" /> Retailer Shop
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-emerald-600 inline-block" /> Central Depot
            </span>
          </div>
        </div>

        {/* Regional Performance & Selected Location Card */}
        <div className="lg:col-span-5 flex flex-col gap-3">
          {selectedPin ? (
            <div className="p-4 rounded-xl border-2 border-brand/30 bg-brand-light/40 dark:bg-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-brand">
                  {selectedPin.type} Detail
                </span>
                <StatusBadge status={selectedPin.status} />
              </div>
              <h4 className="text-sm font-bold text-[#172033] dark:text-white">{selectedPin.title}</h4>
              <p className="text-xs text-slate-600 dark:text-slate-300">{selectedPin.subtitle}</p>
              <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                <div className="bg-white dark:bg-slate-900 p-2 rounded-lg border border-slate-200 dark:border-slate-700">
                  <p className="text-[10px] text-slate-400">{selectedPin.metricLabel}</p>
                  <p className="font-bold text-brand">{selectedPin.metricValue}</p>
                </div>
                <div className="bg-white dark:bg-slate-900 p-2 rounded-lg border border-slate-200 dark:border-slate-700">
                  <p className="text-[10px] text-slate-400">Contact</p>
                  <p className="font-semibold">{selectedPin.phone}</p>
                </div>
              </div>
              <p className="text-[11px] text-slate-500">{selectedPin.extra}</p>
            </div>
          ) : (
            <div className="p-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-xs text-slate-500 text-center">
              Click any Distributor, Retailer, or Depot pin on the Bangladesh map to inspect business metrics.
            </div>
          )}

          {/* Division Summary Table */}
          <div className="flex-1 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span className="text-xs font-bold">Division-Wise Distribution Performance</span>
              <span className="text-[10px] text-slate-400">8 Divisions</span>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {divisionStats.map((div) => (
                <button
                  key={div.id}
                  onClick={() => setDivisionFilter(div.id === divisionFilter ? 'ALL' : div.id)}
                  className={`w-full px-3.5 py-2 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors ${
                    divisionFilter === div.id ? 'bg-brand-light/60 font-semibold' : ''
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-brand" />
                    <span>{div.name}</span>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1" title="Distributors">
                      <Building2 className="w-3 h-3 text-brand" /> {div.distCount}
                    </span>
                    <span className="inline-flex items-center gap-1" title="Retailers">
                      <Store className="w-3 h-3 text-blue-600" /> {div.retCount}
                    </span>
                    <span className="font-bold text-[#172033] dark:text-white w-20 text-right">
                      {formatCompactBDT(div.sales)}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center gap-2">
              <WarehouseIcon className="w-4 h-4 text-emerald-600" />
              <div>
                <p className="text-[10px] text-slate-500">Active Depots</p>
                <p className="font-bold">{BD_WAREHOUSES.length} Warehouses</p>
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center gap-2">
              <Users className="w-4 h-4 text-brand" />
              <div>
                <p className="text-[10px] text-slate-500">Field Force</p>
                <p className="font-bold">{salespersons.length} Salespersons</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
