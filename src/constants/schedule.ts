import { DayIndex, TeachingLevelType } from '../types';

export const DAYS: { index: DayIndex; name: string; shortName: string }[] = [
  { index: 0, name: 'วันจันทร์', shortName: 'จ.' },
  { index: 1, name: 'วันอังคาร', shortName: 'อ.' },
  { index: 2, name: 'วันพุธ', shortName: 'พ.' },
  { index: 3, name: 'วันพฤหัสบดี', shortName: 'พฤ.' },
  { index: 4, name: 'วันศุกร์', shortName: 'ศ.' },
];

export interface PeriodInfo {
  period: number;
  start: string;
  end: string;
  label: string;
}

// 11 คาบ/วัน คาบละ 1 ชั่วโมง เริ่ม 08:30 ถึง 19:30
export const PERIODS: PeriodInfo[] = [
  { period: 1, start: '08:30', end: '09:30', label: '08:30-09:30' },
  { period: 2, start: '09:30', end: '10:30', label: '09:30-10:30' },
  { period: 3, start: '10:30', end: '11:30', label: '10:30-11:30' },
  { period: 4, start: '11:30', end: '12:30', label: '11:30-12:30' },
  { period: 5, start: '12:30', end: '13:30', label: '12:30-13:30' },
  { period: 6, start: '13:30', end: '14:30', label: '13:30-14:30' },
  { period: 7, start: '14:30', end: '15:30', label: '14:30-15:30' },
  { period: 8, start: '15:30', end: '16:30', label: '15:30-16:30' },
  { period: 9, start: '16:30', end: '17:30', label: '16:30-17:30' },
  { period: 10, start: '17:30', end: '18:30', label: '17:30-18:30' },
  { period: 11, start: '18:30', end: '19:30', label: '18:30-19:30' },
];

export const LUNCH_PERIODS = [4, 5] as const;
export const ACTIVITY_DAY: DayIndex = 2; // วันพุธ
export const ACTIVITY_PERIODS = [8, 9] as const; // คาบ 8-9 (15:30-17:30)
export const MAX_TEACHER_PERIODS = 50;

/**
 * คำนวณเกณฑ์ชั่วโมงสอนขั้นต่ำตามชีต "เงื่อนไขพิเศษ" ใน Excel
 */
export function getRecommendedMinPeriods(
  isDepartmentHead: boolean,
  levelType: TeachingLevelType
): { min: number; detail: string } {
  if (!isDepartmentHead) {
    switch (levelType) {
      case 'ปวช.':
        return { min: 18, detail: 'ครูปกติ สอน ปวช. (18 ชม.)' };
      case 'ปวส.':
        return { min: 15, detail: 'ครูปกติ สอน ปวส. (15 ชม.)' };
      case '2 ระดับ (หลัก ปวช.)':
        return { min: 18, detail: 'ครูปกติ 2 ระดับ (ช. 12 + ส. 6 = 18 ชม.)' };
      case '2 ระดับ (หลัก ปวส.)':
        return { min: 15, detail: 'ครูปกติ 2 ระดับ (ส. 10 + ช. 5 = 15 ชม.)' };
    }
  } else {
    switch (levelType) {
      case 'ปวช.':
        return { min: 12, detail: 'หน.งาน/หน.แผนก สอน ปวช. (12 ชม.)' };
      case 'ปวส.':
        return { min: 10, detail: 'หน.งาน/หน.แผนก สอน ปวส. (10 ชม.)' };
      case '2 ระดับ (หลัก ปวช.)':
        return { min: 12, detail: 'หน.งาน/หน.แผนก 2 ระดับ (ช. 8 + ส. 4 = 12 ชม.)' };
      case '2 ระดับ (หลัก ปวส.)':
        return { min: 10, detail: 'หน.งาน/หน.แผนก 2 ระดับ (ส. 7 + ช. 3 = 10 ชม.)' };
    }
  }
}
