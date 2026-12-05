import * as XLSX from 'xlsx';
import { DAYS, PERIODS } from '../constants/schedule';
import { Room, ScheduleSlot, StudentGroup, Teacher } from '../types';

export function exportTimetableToExcel(params: {
  title: string;
  subtitle: string;
  slots: ScheduleSlot[];
  teachers: Teacher[];
  studentGroups: StudentGroup[];
  rooms: Room[];
  filename: string;
}) {
  const { title, subtitle, slots, teachers, studentGroups, rooms, filename } = params;
  const teacherMap = new Map(teachers.map((t) => [t.id, t]));
  const groupMap = new Map(studentGroups.map((g) => [g.id, g]));
  const roomMap = new Map(rooms.map((r) => [r.id, r]));

  const rows: (string | number)[][] = [
    [title],
    [subtitle],
    [],
    ['วัน / คาบ', '08:00-08:30', ...PERIODS.map((p) => `คาบ ${p.period} (${p.label})`)],
  ];

  for (const d of DAYS) {
    const row: string[] = [d.name, 'กิจกรรมหน้าเสาธง'];
    for (const p of PERIODS) {
      const cellSlots = slots.filter((s) => s.day === d.index && s.period === p.period);
      if (cellSlots.length === 0) {
        row.push('');
      } else {
        const text = cellSlots
          .map((s) => {
            const roomCode = s.roomId ? roomMap.get(s.roomId)?.code || '' : '';
            const groups = s.groupIds
              .map((gid) => groupMap.get(gid)?.shortName || '')
              .filter(Boolean)
              .join(', ');
            const tName = s.teacherId ? teacherMap.get(s.teacherId)?.fullName || '' : '';
            return [s.subjectCode, roomCode, groups, tName].filter(Boolean).join(' | ');
          })
          .join('\n');
        row.push(text);
      }
    }
    rows.push(row);
  }

  const ws = XLSX.utils.aoa_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'ตารางสอน');
  XLSX.writeFile(wb, `${filename}.xlsx`);
}
