export type DayIndex = 0 | 1 | 2 | 3 | 4; // 0=จันทร์, 1=อังคาร, 2=พุธ, 3=พฤหัสบดี, 4=ศุกร์

export type EducationLevel = 'ปวช.' | 'ปวส.';

export type TeachingLevelType = 'ปวช.' | 'ปวส.' | '2 ระดับ (หลัก ปวช.)' | '2 ระดับ (หลัก ปวส.)';

export type RoomType = 'lecture' | 'lab' | 'activity' | 'workplace';

export interface Signatory {
  role: string;
  name: string;
}

export interface Institution {
  id: string;
  name: string;
  logoUrl?: string;
  signatories: Signatory[];
}

export interface Semester {
  id: string;
  term: number; // 1, 2, 3
  academicYear: string; // e.g. '2569'
  isActive: boolean;
}

export interface Department {
  id: string;
  code: string; // e.g. '901'
  name: string; // e.g. 'เทคโนโลยีสารสนเทศและการสื่อสาร'
}

export interface TimeSlotRef {
  day: DayIndex;
  period: number; // 1..11
}

export interface HomeroomPref {
  day: DayIndex;
  period: number; // 1..11
  groupId: string;
}

export interface Teacher {
  id: string;
  code: string; // e.g. '901001'
  fullName: string;
  education: string;
  position: string;
  departmentId: string;
  isDepartmentHead: boolean;
  teachingLevelType: TeachingLevelType;
  minPeriods: number;
  maxPeriods: number;
  unavailableSlots: TimeSlotRef[];
  homeroom?: HomeroomPref | null;
}

export interface StudentGroup {
  id: string;
  code: string; // e.g. '692190101'
  name: string;
  shortName: string; // e.g. 'IT.1/1', 'สIT.1/1'
  level: EducationLevel;
  year: number; // 1, 2, 3
  studentCount: number;
  departmentId: string;
  note?: string;
}

export interface Subject {
  id: string;
  code: string; // e.g. '31901-2005'
  name: string;
  theoryHours: number; // ท.
  practiceHours: number; // ป.
  credits: number; // น.
  totalPeriods: number; // ชม.สอนจริง/สัปดาห์
  level: EducationLevel;
  requiresLab: boolean;
}

export interface Room {
  id: string;
  code: string; // e.g. 'IT4'
  name: string;
  type: RoomType;
  capacity: number;
  departmentId: string;
}

export interface TeachingAssignment {
  id: string;
  semesterId: string;
  subjectId: string;
  teacherId: string;
  groupIds: string[]; // 1 กลุ่ม (เรียนแยก) หรือหลายกลุ่ม (เรียนรวม)
  periodsPerWeek: number;
  preferredRoomId?: string;
  note?: string;
}

export type SlotType = 'class' | 'activity' | 'homeroom' | 'plc';

export interface ScheduleSlot {
  id: string;
  day: DayIndex;
  period: number; // 1..11
  type: SlotType;
  assignmentId?: string;
  subjectId?: string;
  subjectCode: string;
  subjectName: string;
  teacherId?: string;
  groupIds: string[];
  roomId?: string;
  isLocked?: boolean;
}

export interface ConstraintViolation {
  severity: 'hard' | 'soft';
  code: string;
  message: string;
}

export interface ValidationReport {
  hardViolations: ConstraintViolation[];
  softWarnings: ConstraintViolation[];
  totalAssignedSlots: number;
  totalRequestedSlots: number;
  generatedAt: string;
}

export interface TimetableDoc {
  id: string; // usually semesterId
  semesterId: string;
  status: 'draft' | 'published';
  slots: ScheduleSlot[];
  validationReport: ValidationReport;
  updatedAt: string;
}
