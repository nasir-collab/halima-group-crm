import { Division, District, Territory, Branch, Warehouse, RouteItem } from '@/types';

export const BD_DIVISIONS: Division[] = [
  { id: 'div-dhk', name: 'Dhaka', lat: 23.8103, lng: 90.4125 },
  { id: 'div-ctg', name: 'Chattogram', lat: 22.3569, lng: 91.7832 },
  { id: 'div-syl', name: 'Sylhet', lat: 24.8949, lng: 91.8687 },
  { id: 'div-raj', name: 'Rajshahi', lat: 24.3745, lng: 88.6042 },
  { id: 'div-khl', name: 'Khulna', lat: 22.8456, lng: 89.5403 },
  { id: 'div-bar', name: 'Barishal', lat: 22.7010, lng: 90.3535 },
  { id: 'div-rng', name: 'Rangpur', lat: 25.7439, lng: 89.2752 },
  { id: 'div-mym', name: 'Mymensingh', lat: 24.7471, lng: 90.4203 },
];

export const BD_DISTRICTS: District[] = [
  // Dhaka Division (6)
  { id: 'dst-dhk', divisionId: 'div-dhk', name: 'Dhaka', lat: 23.8103, lng: 90.4125 },
  { id: 'dst-gzp', divisionId: 'div-dhk', name: 'Gazipur', lat: 23.9999, lng: 90.4203 },
  { id: 'dst-nyg', divisionId: 'div-dhk', name: 'Narayanganj', lat: 23.6238, lng: 90.5000 },
  { id: 'dst-nrs', divisionId: 'div-dhk', name: 'Narsingdi', lat: 23.9230, lng: 90.7177 },
  { id: 'dst-tng', divisionId: 'div-dhk', name: 'Tangail', lat: 24.2513, lng: 89.9167 },
  { id: 'dst-frd', divisionId: 'div-dhk', name: 'Faridpur', lat: 23.6071, lng: 89.8429 },
  // Chattogram Division (6)
  { id: 'dst-ctg', divisionId: 'div-ctg', name: 'Chattogram', lat: 22.3569, lng: 91.7832 },
  { id: 'dst-cml', divisionId: 'div-ctg', name: 'Cumilla', lat: 23.4607, lng: 91.1809 },
  { id: 'dst-cxb', divisionId: 'div-ctg', name: "Cox's Bazar", lat: 21.4272, lng: 92.0058 },
  { id: 'dst-nkl', divisionId: 'div-ctg', name: 'Noakhali', lat: 22.8696, lng: 91.0995 },
  { id: 'dst-fni', divisionId: 'div-ctg', name: 'Feni', lat: 23.0159, lng: 91.3976 },
  { id: 'dst-bra', divisionId: 'div-ctg', name: 'Brahmanbaria', lat: 23.9571, lng: 91.1119 },
  // Sylhet Division (4)
  { id: 'dst-syl', divisionId: 'div-syl', name: 'Sylhet', lat: 24.8949, lng: 91.8687 },
  { id: 'dst-mvl', divisionId: 'div-syl', name: 'Moulvibazar', lat: 24.4829, lng: 91.7774 },
  { id: 'dst-hbg', divisionId: 'div-syl', name: 'Habiganj', lat: 24.3749, lng: 91.4155 },
  { id: 'dst-snm', divisionId: 'div-syl', name: 'Sunamganj', lat: 25.0658, lng: 91.3950 },
  // Rajshahi Division (4)
  { id: 'dst-raj', divisionId: 'div-raj', name: 'Rajshahi', lat: 24.3745, lng: 88.6042 },
  { id: 'dst-bog', divisionId: 'div-raj', name: 'Bogura', lat: 24.8465, lng: 89.3773 },
  { id: 'dst-pbn', divisionId: 'div-raj', name: 'Pabna', lat: 24.0063, lng: 89.2372 },
  { id: 'dst-srj', divisionId: 'div-raj', name: 'Sirajganj', lat: 24.4534, lng: 89.7007 },
  // Khulna Division (4)
  { id: 'dst-khl', divisionId: 'div-khl', name: 'Khulna', lat: 22.8456, lng: 89.5403 },
  { id: 'dst-jsr', divisionId: 'div-khl', name: 'Jashore', lat: 23.1664, lng: 89.2081 },
  { id: 'dst-kst', divisionId: 'div-khl', name: 'Kushtia', lat: 23.9013, lng: 89.1205 },
  { id: 'dst-stk', divisionId: 'div-khl', name: 'Satkhira', lat: 22.7185, lng: 89.0705 },
  // Barishal Division (2)
  { id: 'dst-bar', divisionId: 'div-bar', name: 'Barishal', lat: 22.7010, lng: 90.3535 },
  { id: 'dst-ptk', divisionId: 'div-bar', name: 'Patuakhali', lat: 22.3596, lng: 90.3299 },
  // Rangpur Division (2)
  { id: 'dst-rng', divisionId: 'div-rng', name: 'Rangpur', lat: 25.7439, lng: 89.2752 },
  { id: 'dst-dnj', divisionId: 'div-rng', name: 'Dinajpur', lat: 25.6279, lng: 88.6332 },
  // Mymensingh Division (2)
  { id: 'dst-mym', divisionId: 'div-mym', name: 'Mymensingh', lat: 24.7471, lng: 90.4203 },
  { id: 'dst-jmr', divisionId: 'div-mym', name: 'Jamalpur', lat: 24.9375, lng: 89.9378 },
];

export const BD_BRANCHES: Branch[] = [
  { id: 'br-cml-hq', code: 'BR-CML', name: 'Cumilla Corporate HQ', divisionId: 'div-ctg', districtId: 'dst-cml', address: 'Halima Siraj Tower, Block-C, Holding-1261, Adorsho Sadar, Cumilla-3500', phone: '+880 1700-001001', managerName: 'Md. Tareq Mahmud', status: 'Active' },
  { id: 'br-dhk-c', code: 'BR-DHK-C', name: 'Dhaka Gulistan Hub', divisionId: 'div-dhk', districtId: 'dst-dhk', address: 'Sundarban Square Super Market, Level-4, Gulistan, Dhaka-1000', phone: '+880 1700-001002', managerName: 'Kamrul Hasan Chowdhury', status: 'Active' },
  { id: 'br-dhk-n', code: 'BR-DHK-N', name: 'Dhaka Uttara & Gazipur', divisionId: 'div-dhk', districtId: 'dst-gzp', address: 'Sector 7, Sonargaon Janapath, Uttara, Dhaka-1230', phone: '+880 1700-001003', managerName: 'Farhana Yasmin', status: 'Active' },
  { id: 'br-ctg', code: 'BR-CTG', name: 'Chattogram Agrabad Branch', divisionId: 'div-ctg', districtId: 'dst-ctg', address: 'Riyazuddin Bazar & Agrabad Commercial Area, Chattogram-4100', phone: '+880 1700-001004', managerName: 'Imran Hossain', status: 'Active' },
  { id: 'br-syl', code: 'BR-SYL', name: 'Sylhet Zindabazar Branch', divisionId: 'div-syl', districtId: 'dst-syl', address: 'Karim Ullah Market, Bondorbazar, Sylhet-3100', phone: '+880 1700-001005', managerName: 'Sajjadur Rahman', status: 'Active' },
  { id: 'br-raj', code: 'BR-RAJ', name: 'Rajshahi & Bogura Branch', divisionId: 'div-raj', districtId: 'dst-bog', address: 'Satmatha Commercial Plaza, Bogura-5800', phone: '+880 1700-001006', managerName: 'Nusrat Jahan', status: 'Active' },
  { id: 'br-khl', code: 'BR-KHL', name: 'Khulna & Jashore Branch', divisionId: 'div-khl', districtId: 'dst-khl', address: 'Jalil Tower, Lower Jessore Road, Khulna-9100', phone: '+880 1700-001007', managerName: 'Mahmudul Hasan', status: 'Active' },
  { id: 'br-bar', code: 'BR-BAR', name: 'Barishal Southern Branch', divisionId: 'div-bar', districtId: 'dst-bar', address: 'Sadar Road Commercial Point, Barishal-8200', phone: '+880 1700-001008', managerName: 'Rafiqul Islam', status: 'Active' },
  { id: 'br-rng', code: 'BR-RNG', name: 'Rangpur Northern Branch', divisionId: 'div-rng', districtId: 'dst-rng', address: 'Jahaj Company More, Rangpur-5400', phone: '+880 1700-001009', managerName: 'Shafiqul Alam', status: 'Active' },
  { id: 'br-mym', code: 'BR-MYM', name: 'Mymensingh Central Branch', divisionId: 'div-mym', districtId: 'dst-mym', address: 'Ganginar Par Electronics Hub, Mymensingh-2200', phone: '+880 1700-001010', managerName: 'Tanvir Ahmed', status: 'Active' },
];

export const BD_WAREHOUSES: Warehouse[] = [
  { id: 'wh-cml-main', code: 'WH-CML-01', name: 'Cumilla Factory & Central Hub', branchId: 'br-cml-hq', divisionId: 'div-ctg', districtId: 'dst-cml', address: 'BSCIC Industrial Estate, Cumilla-3500', capacityUnits: 450000, managerName: 'Engr. Zakir Hossain', status: 'Active' },
  { id: 'wh-dhk-tejg', code: 'WH-DHK-01', name: 'Dhaka Tejgaon Central Depot', branchId: 'br-dhk-c', divisionId: 'div-dhk', districtId: 'dst-dhk', address: 'Tejgaon Industrial Area, Dhaka-1208', capacityUnits: 380000, managerName: 'Ashraful Karim', status: 'Active' },
  { id: 'wh-ctg-port', code: 'WH-CTG-01', name: 'Chattogram Port Logistics Hub', branchId: 'br-ctg', divisionId: 'div-ctg', districtId: 'dst-ctg', address: 'Halishahar Port Access Road, Chattogram-4216', capacityUnits: 290000, managerName: 'Mizanur Rahman', status: 'Active' },
  { id: 'wh-bog-n', code: 'WH-BOG-01', name: 'Bogura North Bengal Hub', branchId: 'br-raj', divisionId: 'div-raj', districtId: 'dst-bog', address: 'Sherpur Road Distribution Park, Bogura-5800', capacityUnits: 180000, managerName: 'Habibur Rahman', status: 'Active' },
  { id: 'wh-khl-s', code: 'WH-KHL-01', name: 'Khulna & Jashore Regional Depot', branchId: 'br-khl', divisionId: 'div-khl', districtId: 'dst-khl', address: 'Sonadanga Industrial Zone, Khulna-9100', capacityUnits: 150000, managerName: 'Anisuzzaman Khan', status: 'Active' },
];

export const BD_TERRITORIES: Territory[] = Array.from({ length: 50 }, (_, idx) => {
  const dist = BD_DISTRICTS[idx % BD_DISTRICTS.length];
  const zoneSuffix = idx < BD_DISTRICTS.length ? 'Central' : 'Sub-Zone';
  return {
    id: `ter-${String(idx + 1).padStart(2, '0')}`,
    name: `${dist.name} ${zoneSuffix} Territory`,
    divisionId: dist.divisionId,
    districtId: dist.id,
    managerId: `sp-${String((idx % 12) + 1).padStart(3, '0')}`,
    monthlyTarget: 1500000 + (idx % 6) * 350000,
  };
});

export const BD_ROUTES: RouteItem[] = BD_DISTRICTS.slice(0, 20).map((d, idx) => ({
  id: `rt-${String(idx + 1).padStart(2, '0')}`,
  code: `RT-${d.name.slice(0, 3).toUpperCase()}-${idx + 1}`,
  name: `${d.name} Main Wholesale Corridor`,
  territoryId: `ter-${String(idx + 1).padStart(2, '0')}`,
  districtId: d.id,
  stopsCount: 12 + (idx % 10),
  distanceKm: 35 + (idx % 8) * 14,
  status: 'Active',
}));
