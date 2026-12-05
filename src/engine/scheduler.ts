import {
  ConstraintViolation,
  DayIndex,
  Room,
  ScheduleSlot,
  StudentGroup,
  Subject,
  Teacher,
  TeachingAssignment,
  ValidationReport,
} from '../types';
import {
  ACTIVITY_DAY,
  ACTIVITY_PERIODS,
  DAYS,
  LUNCH_PERIODS,
  PERIODS,
} from '../constants/schedule';

export interface SchedulerInput {
  teachers: Teacher[];
  subjects: Subject[];
  studentGroups: StudentGroup[];
  rooms: Room[];
  assignments: TeachingAssignment[];
  lockedSlots?: ScheduleSlot[];
}

export interface SchedulerOutput {
  slots: ScheduleSlot[];
  validationReport: ValidationReport;
}

const ALL_DAYS: DayIndex[] = [0, 1, 2, 3, 4];

function isActivitySlot(day: DayIndex, period: number): boolean {
  return day === ACTIVITY_DAY && (ACTIVITY_PERIODS as readonly number[]).includes(period);
}

function isSharedRoom(room: Room | undefined): boolean {
  return room?.type === 'workplace' || room?.type === 'activity';
}

interface OccupancyState {
  teacherBusy: Set<string>; // `${teacherId}|${day}|${period}`
  groupBusy: Set<string>;   // `${groupId}|${day}|${period}`
  roomBusy: Set<string>;    // `${roomId}|${day}|${period}`
  teacherDayLoad: Map<string, number>; // `${teacherId}|${day}` -> count
  groupDayLoad: Map<string, number>;   // `${groupId}|${day}` -> count
}

function createOccupancy(): OccupancyState {
  return {
    teacherBusy: new Set(),
    groupBusy: new Set(),
    roomBusy: new Set(),
    teacherDayLoad: new Map(),
    groupDayLoad: new Map(),
  };
}

function addSlotToOccupancy(occ: OccupancyState, slot: ScheduleSlot, roomMap: Map<string, Room>) {
  if (slot.teacherId) {
    occ.teacherBusy.add(`${slot.teacherId}|${slot.day}|${slot.period}`);
    const tKey = `${slot.teacherId}|${slot.day}`;
    occ.teacherDayLoad.set(tKey, (occ.teacherDayLoad.get(tKey) || 0) + 1);
  }
  for (const gid of slot.groupIds) {
    occ.groupBusy.add(`${gid}|${slot.day}|${slot.period}`);
    const gKey = `${gid}|${slot.day}`;
    occ.groupDayLoad.set(gKey, (occ.groupDayLoad.get(gKey) || 0) + 1);
  }
  if (slot.roomId) {
    const room = roomMap.get(slot.roomId);
    if (!isSharedRoom(room)) {
      occ.roomBusy.add(`${slot.roomId}|${slot.day}|${slot.period}`);
    }
  }
}

/**
 * ตรวจสอบว่าหากวางคาบ periods[] ในวัน day สำหรับกลุ่ม groupIds แล้ว
 * ทุกกลุ่มยังคงเหลือคาบพักกลางวัน (คาบ 4 หรือ คาบ 5) ว่างอย่างน้อย 1 คาบ
 */
function preservesLunchBreak(
  occ: OccupancyState,
  groupIds: string[],
  day: DayIndex,
  periodsToOccupy: number[]
): boolean {
  const addingSet = new Set(periodsToOccupy);
  for (const gid of groupIds) {
    const p4Busy = occ.groupBusy.has(`${gid}|${day}|4`) || addingSet.has(4);
    const p5Busy = occ.groupBusy.has(`${gid}|${day}|5`) || addingSet.has(5);
    if (p4Busy && p5Busy) {
      return false;
    }
  }
  return true;
}

function canPlacePeriods(
  occ: OccupancyState,
  teacherId: string,
  groupIds: string[],
  roomId: string | undefined,
  roomMap: Map<string, Room>,
  day: DayIndex,
  periods: number[]
): boolean {
  for (const p of periods) {
    if (p < 1 || p > 11) return false;
    if (isActivitySlot(day, p)) return false;
    if (occ.teacherBusy.has(`${teacherId}|${day}|${p}`)) return false;
    for (const gid of groupIds) {
      if (occ.groupBusy.has(`${gid}|${day}|${p}`)) return false;
    }
    if (roomId) {
      const room = roomMap.get(roomId);
      if (!isSharedRoom(room) && occ.roomBusy.has(`${roomId}|${day}|${p}`)) {
        return false;
      }
    }
  }
  return preservesLunchBreak(occ, groupIds, day, periods);
}

/**
 * สร้างชุดตัวเลือกของคาบเรียนใน 1 วัน สำหรับจำนวนคาบที่ต้องการ
 * - สำหรับ 5 คาบ: แบ่งเป็น 3 คาบเช้า + 2 คาบบ่าย โดยเว้นคาบพักกลางวัน (4 หรือ 5) คั่นกลาง
 * - สำหรับ 4 คาบ: จัดติดกัน 4 คาบ หรือ 2+2 คั่นพักกลางวัน
 * - สำหรับ 1-3 คาบ: จัดติดกันในวันเดียว
 */
function getDayPeriodPatterns(count: number): number[][] {
  if (count === 5) {
    // 3 เช้า + 2 บ่าย (ตามตัวอย่างตารางสอน)
    return [
      [1, 2, 3, 5, 6],
      [1, 2, 3, 6, 7],
      [2, 3, 4, 6, 7],
      [1, 2, 3, 7, 8],
      [2, 3, 4, 7, 8],
      [1, 2, 3, 8, 9],
      [2, 3, 4, 8, 9],
      [1, 2, 3, 9, 10],
      [2, 3, 4, 9, 10],
      [1, 2, 3, 10, 11],
      [2, 3, 4, 10, 11],
    ];
  }
  if (count === 4) {
    const patterns: number[][] = [
      [1, 2, 3, 4],
      [6, 7, 8, 9],
      [5, 6, 7, 8],
      [7, 8, 9, 10],
      [8, 9, 10, 11],
      [2, 3, 5, 6],
      [1, 2, 5, 6],
      [2, 3, 6, 7],
      [1, 2, 6, 7],
    ];
    return patterns;
  }
  // 1, 2, 3 คาบติดกัน
  const patterns: number[][] = [];
  for (let start = 1; start <= 12 - count; start++) {
    const block: number[] = [];
    for (let k = 0; k < count; k++) block.push(start + k);
    patterns.push(block);
  }
  return patterns;
}

function getCandidateRooms(
  preferredRoomId: string | undefined,
  subject: Subject | undefined,
  rooms: Room[]
): (string | undefined)[] {
  const candidates: string[] = [];
  if (preferredRoomId) candidates.push(preferredRoomId);

  const matchingType = rooms.filter((r) => {
    if (r.id === preferredRoomId) return false;
    if (r.type === 'activity' || r.type === 'workplace') return false;
    if (subject?.requiresLab) return r.type === 'lab';
    return r.type === 'lecture' || r.type === 'lab';
  });
  for (const r of matchingType) candidates.push(r.id);

  // Fallback any non-activity room
  for (const r of rooms) {
    if (!candidates.includes(r.id) && r.type !== 'activity') {
      candidates.push(r.id);
    }
  }
  return candidates.length > 0 ? candidates : [undefined];
}

function scorePlacement(
  occ: OccupancyState,
  teacher: Teacher | undefined,
  groupIds: string[],
  day: DayIndex,
  periods: number[],
  roomId: string | undefined,
  preferredRoomId: string | undefined
): number {
  let score = 0;

  // Soft constraint 1: หลีกเลี่ยงคาบที่ครูไม่สะดวกสอน (penalty สูงมาก)
  const unavail = teacher?.unavailableSlots || [];
  for (const p of periods) {
    if (unavail.some((u) => u.day === day && u.period === p)) {
      score += 500;
    }
    // หลีกเลี่ยงคาบค่ำ (10-11) ถ้าเลือกคาบกลางวันได้
    if (p === 10) score += 25;
    if (p === 11) score += 45;
  }

  // ใช้ห้องที่แนะนำจะได้คะแนนดีกว่า
  if (preferredRoomId && roomId !== preferredRoomId) {
    score += 15;
  }

  // กระจายภาระงานให้สมดุลในแต่ละวัน
  if (teacher) {
    score += (occ.teacherDayLoad.get(`${teacher.id}|${day}`) || 0) * 6;
  }
  for (const gid of groupIds) {
    score += (occ.groupDayLoad.get(`${gid}|${day}`) || 0) * 4;
  }

  return score;
}

export function generateTimetable(input: SchedulerInput): SchedulerOutput {
  const { teachers, subjects, studentGroups, rooms, assignments, lockedSlots = [] } = input;
  const teacherMap = new Map(teachers.map((t) => [t.id, t]));
  const subjectMap = new Map(subjects.map((s) => [s.id, s]));
  const roomMap = new Map(rooms.map((r) => [r.id, r]));
  const occ = createOccupancy();
  const slots: ScheduleSlot[] = [];
  const softWarnings: ConstraintViolation[] = [];
  const hardViolations: ConstraintViolation[] = [];

  let slotCounter = 1;
  const nextSlotId = () => `slot_${slotCounter++}`;

  // 1. วางคาบที่ผู้ใช้ล็อกไว้ก่อน
  const lockedPeriodsByAssignment = new Map<string, number>();
  for (const ls of lockedSlots) {
    slots.push({ ...ls });
    addSlotToOccupancy(occ, ls, roomMap);
    if (ls.assignmentId) {
      lockedPeriodsByAssignment.set(
        ls.assignmentId,
        (lockedPeriodsByAssignment.get(ls.assignmentId) || 0) + 1
      );
    }
  }

  // 2. Hard Constraint: สงวนวันพุธ คาบ 8-9 เป็นคาบกิจกรรมสำหรับทุกกลุ่มเรียน
  const activityRoom = rooms.find((r) => r.type === 'activity');
  if (studentGroups.length > 0) {
    for (const p of ACTIVITY_PERIODS) {
      const alreadyHasActivity = slots.some(
        (s) => s.day === ACTIVITY_DAY && s.period === p && s.type === 'activity'
      );
      if (!alreadyHasActivity) {
        const actSlot: ScheduleSlot = {
          id: nextSlotId(),
          day: ACTIVITY_DAY,
          period: p,
          type: 'activity',
          subjectCode: '30000-2002',
          subjectName: 'กิจกรรมองค์การวิชาชีพ',
          groupIds: studentGroups.map((g) => g.id),
          roomId: activityRoom?.id,
          isLocked: true,
        };
        slots.push(actSlot);
        addSlotToOccupancy(occ, actSlot, roomMap);
      }
    }
  }

  // 3. Soft Constraint: วางคาบ Home Room (1 คาบ) ตามที่ครูกำหนด
  for (const t of teachers) {
    if (!t.homeroom) continue;
    const { day, period, groupId } = t.homeroom;
    const alreadyPlaced = slots.some(
      (s) => s.type === 'homeroom' && s.teacherId === t.id && s.day === day && s.period === period
    );
    if (alreadyPlaced) continue;

    if (canPlacePeriods(occ, t.id, [groupId], undefined, roomMap, day, [period])) {
      const hrSlot: ScheduleSlot = {
        id: nextSlotId(),
        day,
        period,
        type: 'homeroom',
        subjectCode: 'HOMEROOM',
        subjectName: 'กิจกรรมโฮมรูม (Home Room)',
        teacherId: t.id,
        groupIds: [groupId],
      };
      slots.push(hrSlot);
      addSlotToOccupancy(occ, hrSlot, roomMap);
    } else {
      softWarnings.push({
        severity: 'soft',
        code: 'HOMEROOM_CONFLICT',
        message: `ไม่สามารถจัดคาบ Home Room ให้ ${t.fullName} (${DAYS[day].name} คาบ ${period}) ได้เนื่องจากติดเงื่อนไขหลัก`,
      });
    }
  }

  // 4. จัดเรียงรายวิชาที่ต้องลงตาราง (MRV: เรียนรวมหลายกลุ่ม > คาบเยอะ > ครูมีข้อจำกัดเยอะ)
  const sortedAssignments = assignments.slice().sort((a, b) => {
    if (b.groupIds.length !== a.groupIds.length) return b.groupIds.length - a.groupIds.length;
    if (b.periodsPerWeek !== a.periodsPerWeek) return b.periodsPerWeek - a.periodsPerWeek;
    const uA = teacherMap.get(a.teacherId)?.unavailableSlots?.length || 0;
    const uB = teacherMap.get(b.teacherId)?.unavailableSlots?.length || 0;
    return uB - uA;
  });

  // Helper เพื่อวางบล็อกคาบเดี่ยว/หลายคาบในวันเดียว
  const tryPlaceBlock = (
    asg: TeachingAssignment,
    count: number,
    subject: Subject | undefined,
    teacher: Teacher | undefined,
    preferredDays?: DayIndex[]
  ): boolean => {
    const patterns = getDayPeriodPatterns(count);
    const candidateRooms = getCandidateRooms(asg.preferredRoomId, subject, rooms);
    const daysToTry = preferredDays || ALL_DAYS;

    let best: { day: DayIndex; periods: number[]; roomId: string | undefined; score: number } | null =
      null;

    for (const day of daysToTry) {
      for (const periods of patterns) {
        for (const roomId of candidateRooms) {
          if (canPlacePeriods(occ, asg.teacherId, asg.groupIds, roomId, roomMap, day, periods)) {
            const sc = scorePlacement(
              occ,
              teacher,
              asg.groupIds,
              day,
              periods,
              roomId,
              asg.preferredRoomId
            );
            if (!best || sc < best.score) {
              best = { day, periods, roomId, score: sc };
            }
            // ถ้าได้ห้องที่แนะนำและคะแนนต่ำมากแล้ว ไม่ต้องลองห้องสำรองอื่นใน pattern เดียวกัน
            if (roomId === asg.preferredRoomId && sc < 50) break;
          }
        }
      }
    }

    if (!best) return false;

    for (const p of best.periods) {
      const newSlot: ScheduleSlot = {
        id: nextSlotId(),
        day: best.day,
        period: p,
        type: 'class',
        assignmentId: asg.id,
        subjectId: asg.subjectId,
        subjectCode: subject?.code || '-',
        subjectName: subject?.name || 'ไม่ระบุวิชา',
        teacherId: asg.teacherId,
        groupIds: asg.groupIds,
        roomId: best.roomId,
      };
      slots.push(newSlot);
      addSlotToOccupancy(occ, newSlot, roomMap);
    }
    return true;
  };

  // 5. วางทุกรายวิชาลงตาราง
  for (const asg of sortedAssignments) {
    const alreadyLocked = lockedPeriodsByAssignment.get(asg.id) || 0;
    const remaining = Math.max(0, asg.periodsPerWeek - alreadyLocked);
    if (remaining === 0) continue;

    const subject = subjectMap.get(asg.subjectId);
    const teacher = teacherMap.get(asg.teacherId);

    // พยายามวางตามแพทเทิร์นหลัก (5 คาบ = 3 เช้า + 2 บ่ายในวันเดียว)
    let placed = tryPlaceBlock(asg, remaining, subject, teacher);

    // Fallback กรณี 5 คาบลงวันเดียวกันไม่ได้ -> แยก 3 คาบ + 2 คาบคนละวัน
    if (!placed && remaining === 5) {
      const p3 = tryPlaceBlock(asg, 3, subject, teacher);
      const p2 = p3 ? tryPlaceBlock(asg, 2, subject, teacher) : false;
      placed = p3 && p2;
      if (placed) {
        softWarnings.push({
          severity: 'soft',
          code: 'SPLIT_ACROSS_DAYS',
          message: `วิชา ${subject?.code || asg.subjectId} (5 คาบ) ถูกแยกจัดเป็น 3+2 คาบคนละวันเนื่องจากวันเดียวกันไม่ว่าง`,
        });
      }
    }

    // Fallback กรณี 4 คาบ -> แยก 2+2
    if (!placed && remaining === 4) {
      const p2a = tryPlaceBlock(asg, 2, subject, teacher);
      const p2b = p2a ? tryPlaceBlock(asg, 2, subject, teacher) : false;
      placed = p2a && p2b;
    }

    // Fallback สุดท้าย: วางทีละ 1 คาบ
    if (!placed) {
      let placedCount = 0;
      for (let i = 0; i < remaining; i++) {
        if (tryPlaceBlock(asg, 1, subject, teacher)) {
          placedCount++;
        }
      }
      if (placedCount < remaining) {
        hardViolations.push({
          severity: 'hard',
          code: 'UNPLACED_SLOTS',
          message: `ไม่สามารถจัดลงตารางได้ครบ: ${subject?.code || asg.subjectId} (${teacher?.fullName || ''}) จัดได้ ${placedCount}/${remaining} คาบ`,
        });
      }
    }
  }

  // 6. ตรวจสอบ Validation Report ฉบับสมบูรณ์
  const validationReport = validateTimetable(
    { teachers, subjects, studentGroups, rooms, assignments },
    slots,
    hardViolations,
    softWarnings
  );

  return { slots, validationReport };
}

/**
 * ตรวจสอบเงื่อนไข Hard Constraints และ Soft Constraints ทั้งหมดของตารางสอน
 * (ใช้ได้ทั้งหลัง Auto-Schedule และหลังแก้ไขคาบด้วยมือ)
 */
export function validateTimetable(
  input: Omit<SchedulerInput, 'lockedSlots'>,
  slots: ScheduleSlot[],
  extraHard: ConstraintViolation[] = [],
  extraSoft: ConstraintViolation[] = []
): ValidationReport {
  const { teachers, studentGroups, rooms, assignments } = input;
  const teacherMap = new Map(teachers.map((t) => [t.id, t]));
  const groupMap = new Map(studentGroups.map((g) => [g.id, g]));
  const roomMap = new Map(rooms.map((r) => [r.id, r]));

  const hardViolations: ConstraintViolation[] = [...extraHard];
  const softWarnings: ConstraintViolation[] = [...extraSoft];

  const teacherSlotMap = new Map<string, ScheduleSlot>();
  const groupSlotMap = new Map<string, ScheduleSlot>();
  const roomSlotMap = new Map<string, ScheduleSlot>();

  for (const s of slots) {
    // ตรวจขอบเขตวัน/คาบ
    if (s.day < 0 || s.day > 4 || s.period < 1 || s.period > 11) {
      hardViolations.push({
        severity: 'hard',
        code: 'OUT_OF_RANGE',
        message: `คาบ ${s.subjectCode} อยู่นอกช่วงจันทร์–ศุกร์ คาบ 1–11`,
      });
    }

    // ตรวจวันพุธ คาบ 8-9
    if (isActivitySlot(s.day, s.period) && s.type !== 'activity') {
      hardViolations.push({
        severity: 'hard',
        code: 'ACTIVITY_SLOT_VIOLATION',
        message: `${s.subjectCode} ถูกจัดทับวันพุธ คาบ ${s.period} ซึ่งสงวนไว้สำหรับคาบกิจกรรม`,
      });
    }

    // ตรวจครูชนกัน + Soft Constraint ครูไม่สะดวกสอน
    if (s.teacherId) {
      const tk = `${s.teacherId}|${s.day}|${s.period}`;
      if (teacherSlotMap.has(tk)) {
        const t = teacherMap.get(s.teacherId);
        hardViolations.push({
          severity: 'hard',
          code: 'TEACHER_CONFLICT',
          message: `ครู ${t?.fullName || s.teacherId} มีคาบสอนซ้อนกันใน${DAYS[s.day]?.name} คาบ ${s.period}`,
        });
      } else {
        teacherSlotMap.set(tk, s);
      }

      const teacher = teacherMap.get(s.teacherId);
      if (teacher?.unavailableSlots?.some((u) => u.day === s.day && u.period === s.period)) {
        softWarnings.push({
          severity: 'soft',
          code: 'TEACHER_UNAVAILABLE',
          message: `${teacher.fullName} ถูกจัดสอน ${s.subjectCode} ใน${DAYS[s.day]?.name} คาบ ${s.period} (ช่วงเวลาที่ระบุว่าไม่สะดวก)`,
        });
      }
    }

    // ตรวจกลุ่มเรียนชนกัน
    for (const gid of s.groupIds) {
      const gk = `${gid}|${s.day}|${s.period}`;
      if (groupSlotMap.has(gk)) {
        const g = groupMap.get(gid);
        hardViolations.push({
          severity: 'hard',
          code: 'GROUP_CONFLICT',
          message: `กลุ่ม ${g?.shortName || gid} มีคาบเรียนซ้อนกันใน${DAYS[s.day]?.name} คาบ ${s.period}`,
        });
      } else {
        groupSlotMap.set(gk, s);
      }
    }

    // ตรวจห้องเรียนชนกัน
    if (s.roomId) {
      const room = roomMap.get(s.roomId);
      if (!isSharedRoom(room)) {
        const rk = `${s.roomId}|${s.day}|${s.period}`;
        if (roomSlotMap.has(rk)) {
          hardViolations.push({
            severity: 'hard',
            code: 'ROOM_CONFLICT',
            message: `ห้อง ${room?.code || s.roomId} ถูกใช้งานซ้อนกันใน${DAYS[s.day]?.name} คาบ ${s.period}`,
          });
        } else {
          roomSlotMap.set(rk, s);
        }
      }
    }
  }

  // ตรวจคาบพักกลางวันของทุกกลุ่มเรียน (คาบ 4 หรือ 5 ต้องว่างอย่างน้อย 1 คาบ)
  for (const g of studentGroups) {
    for (const day of ALL_DAYS) {
      const p4 = groupSlotMap.has(`${g.id}|${day}|${LUNCH_PERIODS[0]}`);
      const p5 = groupSlotMap.has(`${g.id}|${day}|${LUNCH_PERIODS[1]}`);
      if (p4 && p5) {
        hardViolations.push({
          severity: 'hard',
          code: 'NO_LUNCH_BREAK',
          message: `กลุ่ม ${g.shortName} ไม่มีคาบพักกลางวัน (คาบ 4 และ 5 ไม่ว่างทั้งคู่) ใน${DAYS[day].name}`,
        });
      }
    }
  }

  // ตรวจภาระงานสอนครูเทียบเกณฑ์เงื่อนไขพิเศษ (minPeriods .. maxPeriods)
  for (const t of teachers) {
    const teacherPeriods = slots.filter(
      (s) => s.teacherId === t.id && (s.type === 'class' || s.type === 'homeroom')
    ).length;
    if (teacherPeriods > 0 && teacherPeriods < t.minPeriods) {
      hardViolations.push({
        severity: 'hard',
        code: 'TEACHER_UNDERLOAD',
        message: `${t.fullName} มีคาบสอน ${teacherPeriods} คาบ/สัปดาห์ (ต่ำกว่าเกณฑ์ขั้นต่ำ ${t.minPeriods} คาบ)`,
      });
    } else if (teacherPeriods > t.maxPeriods) {
      hardViolations.push({
        severity: 'hard',
        code: 'TEACHER_OVERLOAD',
        message: `${t.fullName} มีคาบสอน ${teacherPeriods} คาบ/สัปดาห์ (เกินสูงสุด ${t.maxPeriods} คาบ)`,
      });
    }
  }

  const totalRequestedSlots = assignments.reduce((sum, a) => sum + a.periodsPerWeek, 0);
  const totalAssignedSlots = slots.filter((s) => s.type === 'class').length;

  return {
    hardViolations,
    softWarnings,
    totalAssignedSlots,
    totalRequestedSlots,
    generatedAt: new Date().toISOString(),
  };
}

export { PERIODS };
