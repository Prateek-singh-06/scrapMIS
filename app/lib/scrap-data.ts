import Papa from 'papaparse';

export const SHEET_1_CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vRldwbPNSjeiFNDtRIOa1ZI1s2qc24Cd5pSGcULJc-JxIKTrbjfeOYdUL54Xn3W_JK04OfuZoC_jnRJ/pub?gid=526252885&single=true&output=csv';
export const SHEET_2_CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vRldwbPNSjeiFNDtRIOa1ZI1s2qc24Cd5pSGcULJc-JxIKTrbjfeOYdUL54Xn3W_JK04OfuZoC_jnRJ/pub?gid=2012684&single=true&output=csv';

export interface ScrapOrder {
  sl: string;
  sapSoDate: string;
  status: string;
  soldToCode: string;
  soDate: string;
  party: string;
  item: string;
  approvalStatus: string;
  overAllApprovalStatus: string;
  customerType: string;
  key: string;
  orderType: string;
  plant: string;
  ratePerKg: number;
  orderQtyKg: number;
  dispatchQtyKg: number;
  shortcloseQty: number;
  balanceQtyKg: number;
  valueOfBalanceMaterial: number;
  uom: string;
  orderMt: number;
  dispatchMt: number;
  balanceMt: number;
  ratePerMt: number;
}

export interface DispatchData {
  party: string;
  soNo: string;
  refNo: string;
  invoiceNo: string;
  invDate: string;
  key: string;
  qtyKg: number;
  qtyMt: number;
  rateKg: number;
  rateMt: number;
  basicValue: number;
  totInvValue: number;
  vehicleNo: string;
  itemDescription: string;
  plant: string;
  customerType: string;
}

const parseNumber = (val: string): number => {
  if (!val) return 0;
  const cleaned = val.replace(/,/g, '').trim();
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
};

const parseDate = (val: string): Date | null => {
  if (!val) return null;
  // Handle DD/MM/YYYY
  if (val.includes('/')) {
    const [d, m, y] = val.split('/').map(Number);
    return new Date(y, m - 1, d);
  }
  // Handle DD.MM.YYYY
  if (val.includes('.')) {
    const [d, m, y] = val.split('.').map(Number);
    return new Date(y, m - 1, d);
  }
  return new Date(val);
};

export async function fetchScrapData() {
  try {
    const [res1, res2] = await Promise.all([
      fetch(SHEET_1_CSV_URL),
      fetch(SHEET_2_CSV_URL)
    ]);

    const csv1 = await res1.text();
    const csv2 = await res2.text();

    const orders = Papa.parse(csv1, { header: true }).data.map((row: any) => ({
      sl: row['Sl.'],
      sapSoDate: row['SAP SO Date'],
      status: row['status'],
      soldToCode: row['SOLD TO CODE'],
      soDate: row['SO Date'],
      party: row['Party'],
      item: row['ITEM'],
      approvalStatus: row['Approval Status'],
      overAllApprovalStatus: row['Over all approval Status'],
      customerType: row['CUSTOMER TYPE'],
      key: row['KEY'],
      orderType: row['Order Type'],
      plant: row['Plant'],
      ratePerKg: parseNumber(row['RATE PER KG']),
      orderQtyKg: parseNumber(row['ORDER QTY IN KG']),
      dispatchQtyKg: parseNumber(row['DISPATCH QTY IN KG']),
      shortcloseQty: parseNumber(row['SHORTCLOSE QTY']),
      balanceQtyKg: parseNumber(row['BALANCE QTY IN KG']),
      valueOfBalanceMaterial: parseNumber(row['Value Of Balance Metarial']),
      uom: row['UOM'],
      orderMt: parseNumber(row['ORDER IN MT']),
      dispatchMt: parseNumber(row['DISPATCH IN MT']),
      balanceMt: parseNumber(row['BALANCE IN MT']),
      ratePerMt: parseNumber(row['RATE PER MT']),
    })) as ScrapOrder[];

    const dispatches = Papa.parse(csv2, { header: true }).data.map((row: any) => ({
      party: row['PARTY'],
      soNo: row['SO NO'],
      refNo: row['Ref No'],
      invoiceNo: row['Invoice No'],
      invDate: row['INV DATE'],
      key: row['KEY'],
      qtyKg: parseNumber(row['QTY IN KG']),
      qtyMt: parseNumber(row['QTY IN MT']),
      rateKg: parseNumber(row['RATE/KG']),
      rateMt: parseNumber(row['RATE/MT']),
      basicValue: parseNumber(row[' BASIC VALUE ']),
      totInvValue: parseNumber(row[' TOT INV VALUE ']),
      vehicleNo: row['VEHICLE NO'],
      itemDescription: row['ITEM ESCRIPTION'] || row['ITEM DESCRIPTION'],
      plant: row['PLANT'],
      customerType: row['CUSTOMER TYPE'],
    })) as DispatchData[];

    return { orders: orders.filter(o => o.party), dispatches: dispatches.filter(d => d.party) };
  } catch (error) {
    console.error('Error fetching scrap data:', error);
    return { orders: [], dispatches: [] };
  }
}
