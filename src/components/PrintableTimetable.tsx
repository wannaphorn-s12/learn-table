import React from 'react';
import { DAYS, PERIODS } from '../constants/schedule';
import {
  Department,
  Institution,
  Room,
  ScheduleSlot,
  Semester,
  StudentGroup,
  Subject,
  Teacher,
} from '../types';

interface Props {
  institution: Institution | null;
  semester: Semester | undefined;
  department: Department | undefined;
  viewMode: 'teacher' | 'group' | 'room';
  selectedTeacher?: Teacher;
  selectedGroup?: StudentGroup;
  selectedRoom?: Room;
  slots: ScheduleSlot[];
  subjects: Subject[];
  teachers: Teacher[];
  studentGroups: StudentGroup[];
  rooms: Room[];
}

export const PrintableTimetable: React.FC<Props> = ({
  institution,
  semester,
  department,
  viewMode,
  selectedTeacher,
  selectedGroup,
  selectedRoom,
  slots,
  subjects,
  teachers,
  studentGroups,
  rooms,
}) => {
  const subjectMap = new Map(subjects.map((s) => [s.id, s]));
  const teacherMap = new Map(teachers.map((t) => [t.id, t]));
  const groupMap = new Map(studentGroups.map((g) => [g.id, g]));
  const roomMap = new Map(rooms.map((r) => [r.id, r]));

  // สรุปรายวิชาสำหรับส่วนหัวด้านขวา
  const summaryMap = new Map<
    string,
    { code: string; name: string; t: number; p: number; c: number; hours: number }
  >();
  for (const s of slots) {
    const key = s.subjectCode;
    const sub = s.subjectId ? subjectMap.get(s.subjectId) : undefined;
    const prev = summaryMap.get(key);
    if (prev) {
      prev.hours += 1;
    } else {
      summaryMap.set(key, {
        code: s.subjectCode,
        name: s.subjectName,
        t: sub?.theoryHours ?? 0,
        p: sub?.practiceHours ?? (s.type === 'activity' ? 2 : 0),
        c: sub?.credits ?? 0,
        hours: 1,
      });
    }
  }
  const summaryList = Array.from(summaryMap.values());
  const totals = summaryList.reduce(
    (acc, cur) => ({
      t: acc.t + cur.t,
      p: acc.p + cur.p,
      c: acc.c + cur.c,
      hours: acc.hours + cur.hours,
    }),
    { t: 0, p: 0, c: 0, hours: 0 }
  );

  // ช่วยผสานเซลล์แนวนอนสำหรับคาบที่ติดกันและเป็นวิชา/ห้อง/กลุ่มเดียวกัน
  const buildMergedRow = (dayIndex: number) => {
    const cells: Array<{ colSpan: number; slot?: ScheduleSlot; period: number }> = [];
    let p = 1;
    while (p <= 11) {
      const slot = slots.find((s) => s.day === dayIndex && s.period === p);
      if (!slot) {
        cells.push({ colSpan: 1, period: p });
        p++;
        continue;
      }
      let span = 1;
      while (p + span <= 11) {
        const next = slots.find((s) => s.day === dayIndex && s.period === p + span);
        if (
          next &&
          next.type === slot.type &&
          next.subjectCode === slot.subjectCode &&
          next.roomId === slot.roomId &&
          next.teacherId === slot.teacherId &&
          next.groupIds.join(',') === slot.groupIds.join(',')
        ) {
          span++;
        } else {
          break;
        }
      }
      cells.push({ colSpan: span, slot, period: p });
      p += span;
    }
    return cells;
  };

  return (
    <div className="print-sheet bg-white border border-slate-300 rounded-xl p-5 text-black">
      {/* Header matching Rayong Technical College template */}
      <div className="grid grid-cols-12 gap-4 mb-4 items-start">
        <div className="col-span-5 space-y-1 text-xs leading-relaxed">
          {institution?.logoUrl && (
            <img src={institution.logoUrl} alt="logo" className="h-12 object-contain mb-1" />
          )}
          <div className="text-base font-bold">{institution?.name || 'วิทยาลัยเทคนิคระยอง'}</div>
          <div className="font-semibold">
            ภาคเรียน {semester ? `${semester.term}/${semester.academicYear}` : '-'}
          </div>
          {viewMode === 'teacher' && selectedTeacher && (
            <>
              <div>
                <strong>ผู้สอน:</strong> {selectedTeacher.fullName}
              </div>
              <div>
                <strong>วุฒิการศึกษา:</strong> {selectedTeacher.education || '-'}
              </div>
              <div>
                <strong>แผนกวิชา:</strong> {department?.name || '-'}
              </div>
              {selectedTeacher.position && (
                <div>
                  <strong>หน้าที่พิเศษ:</strong> {selectedTeacher.position}
                </div>
              )}
            </>
          )}
          {viewMode === 'group' && selectedGroup && (
            <>
              <div>
                <strong>กลุ่มเรียน:</strong> {selectedGroup.shortName} ({selectedGroup.name})
              </div>
              <div>
                <strong>ระดับ/ชั้นปี:</strong> {selectedGroup.level} ปี {selectedGroup.year} (จำนวน{' '}
                {selectedGroup.studentCount} คน)
              </div>
              <div>
                <strong>แผนกวิชา:</strong> {department?.name || '-'}
              </div>
            </>
          )}
          {viewMode === 'room' && selectedRoom && (
            <>
              <div>
                <strong>ห้องเรียน:</strong> {selectedRoom.code} — {selectedRoom.name}
              </div>
              <div>
                <strong>ความจุ:</strong> {selectedRoom.capacity} คน
              </div>
            </>
          )}
        </div>

        {/* Right subject summary table */}
        <div className="col-span-7">
          <table className="w-full text-[11px] border-collapse border border-slate-500">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-500 px-1.5 py-1 text-left">รหัสวิชา</th>
                <th className="border border-slate-500 px-1.5 py-1 text-left">ชื่อรายวิชา</th>
                <th className="border border-slate-500 px-1 py-1 text-center w-7">ท.</th>
                <th className="border border-slate-500 px-1 py-1 text-center w-7">ป.</th>
                <th className="border border-slate-500 px-1 py-1 text-center w-7">น.</th>
                <th className="border border-slate-500 px-1 py-1 text-center w-8">ช.</th>
              </tr>
            </thead>
            <tbody>
              {summaryList.map((item) => (
                <tr key={item.code}>
                  <td className="border border-slate-400 px-1.5 py-0.5 font-mono">{item.code}</td>
                  <td className="border border-slate-400 px-1.5 py-0.5">{item.name}</td>
                  <td className="border border-slate-400 px-1 py-0.5 text-center">{item.t}</td>
                  <td className="border border-slate-400 px-1 py-0.5 text-center">{item.p}</td>
                  <td className="border border-slate-400 px-1 py-0.5 text-center">{item.c}</td>
                  <td className="border border-slate-400 px-1 py-0.5 text-center font-semibold">
                    {item.hours}
                  </td>
                </tr>
              ))}
              <tr className="bg-slate-100 font-bold">
                <td colSpan={2} className="border border-slate-500 px-1.5 py-1 text-right">
                  รวม
                </td>
                <td className="border border-slate-500 px-1 py-1 text-center">{totals.t}</td>
                <td className="border border-slate-500 px-1 py-1 text-center">{totals.p}</td>
                <td className="border border-slate-500 px-1 py-1 text-center">{totals.c}</td>
                <td className="border border-slate-500 px-1 py-1 text-center">{totals.hours}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Main Timetable Grid */}
      <table className="w-full text-[11px] border-collapse border border-slate-600 table-fixed">
        <thead>
          <tr className="bg-slate-100">
            <th className="border border-slate-600 p-1 w-20">เวลา</th>
            <th className="border border-slate-600 p-1 w-14 text-[9px]">08:00-08:30</th>
            {PERIODS.map((p) => (
              <th key={p.period} className="border border-slate-600 p-1 text-[9px]">
                {p.label}
              </th>
            ))}
          </tr>
          <tr className="bg-slate-50">
            <th className="border border-slate-600 p-1">วัน / คาบ</th>
            <th className="border border-slate-600 p-1 text-[9px]">หน้าเสาธง</th>
            {PERIODS.map((p) => (
              <th key={p.period} className="border border-slate-600 p-1 font-bold">
                {p.period}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {DAYS.map((d, rowIdx) => {
            const cells = buildMergedRow(d.index);
            return (
              <tr key={d.index} className="h-14">
                <td className="border border-slate-600 p-1 text-center font-semibold bg-slate-50">
                  {d.name}
                </td>
                {rowIdx === 0 && (
                  <td
                    rowSpan={DAYS.length}
                    className="border border-slate-600 p-1 text-center text-[10px] font-medium bg-slate-50 [writing-mode:vertical-rl] rotate-180"
                  >
                    กิจกรรมหน้าเสาธง
                  </td>
                )}
                {cells.map((cell, cIdx) => {
                  if (!cell.slot) {
                    return <td key={cIdx} className="border border-slate-400 p-1" />;
                  }
                  const s = cell.slot;
                  const roomCode = s.roomId ? roomMap.get(s.roomId)?.code : '';
                  const groupNames = s.groupIds
                    .map((gid) => {
                      const g = groupMap.get(gid);
                      return g ? `${g.shortName} (${g.studentCount})` : '';
                    })
                    .filter(Boolean)
                    .join(', ');
                  const teacherName = s.teacherId ? teacherMap.get(s.teacherId)?.fullName : '';

                  return (
                    <td
                      key={cIdx}
                      colSpan={cell.colSpan}
                      className={`border border-slate-600 p-1 text-center align-middle leading-tight ${
                        s.type === 'activity'
                          ? 'bg-amber-50'
                          : s.type === 'homeroom'
                          ? 'bg-emerald-50'
                          : 'bg-blue-50/40'
                      }`}
                    >
                      <div className="font-bold font-mono text-[10px]">{s.subjectCode}</div>
                      {roomCode && <div className="text-[10px] font-semibold">{roomCode}</div>}
                      {viewMode !== 'group' && groupNames && (
                        <div className="text-[9px] text-slate-700 truncate">{groupNames}</div>
                      )}
                      {viewMode !== 'teacher' && teacherName && (
                        <div className="text-[9px] text-slate-700 truncate">{teacherName}</div>
                      )}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>

      {/* Footer Signatories */}
      <div className="grid grid-cols-4 gap-4 mt-6 pt-2 text-center text-[11px]">
        {(institution?.signatories || []).map((sig, i) => (
          <div key={i} className="space-y-1">
            <div className="pt-4">ลงชื่อ..................................................</div>
            <div>({sig.name || '..................................................'})</div>
            <div className="font-medium">{sig.role}</div>
          </div>
        ))}
      </div>
    </div>
  );
};
