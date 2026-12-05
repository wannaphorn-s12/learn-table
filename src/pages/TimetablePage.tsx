import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  Save,
  Printer,
  FileSpreadsheet,
  Lock,
  Unlock,
  AlertTriangle,
  CheckCircle2,
  X,
  Trash2,
  Eye,
  Edit3,
} from 'lucide-react';
import { AppDataBundle, saveTimetable } from '../services/firestoreService';
import { generateTimetable, validateTimetable } from '../engine/scheduler';
import { DAYS, PERIODS } from '../constants/schedule';
import { DayIndex, ScheduleSlot, TimetableDoc, ValidationReport } from '../types';
import { PrintableTimetable } from '../components/PrintableTimetable';
import { exportTimetableToExcel } from '../utils/exportExcel';

interface Props {
  data: AppDataBundle;
  activeSemesterId: string;
}

export const TimetablePage: React.FC<Props> = ({ data, activeSemesterId }) => {
  const existingDoc = data.timetables.find((t) => t.semesterId === activeSemesterId);
  const semAssignments = data.assignments.filter((a) => a.semesterId === activeSemesterId);
  const semester = data.semesters.find((s) => s.id === activeSemesterId);

  const [slots, setSlots] = useState<ScheduleSlot[]>(existingDoc?.slots || []);
  const [report, setReport] = useState<ValidationReport | null>(
    existingDoc?.validationReport || null
  );
  const [viewMode, setViewMode] = useState<'teacher' | 'group' | 'room'>('teacher');
  const [selectedId, setSelectedId] = useState<string>('');
  const [printPreview, setPrintPreview] = useState(false);
  const [editingSlot, setEditingSlot] = useState<ScheduleSlot | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');

  // Sync from Firestore when semester changes
  useEffect(() => {
    setSlots(existingDoc?.slots || []);
    setReport(existingDoc?.validationReport || null);
  }, [activeSemesterId, existingDoc?.updatedAt]);

  // Default selected entity per viewMode
  useEffect(() => {
    if (viewMode === 'teacher' && !data.teachers.some((t) => t.id === selectedId)) {
      setSelectedId(data.teachers[0]?.id || '');
    } else if (viewMode === 'group' && !data.studentGroups.some((g) => g.id === selectedId)) {
      setSelectedId(data.studentGroups[0]?.id || '');
    } else if (viewMode === 'room' && !data.rooms.some((r) => r.id === selectedId)) {
      setSelectedId(data.rooms[0]?.id || '');
    }
  }, [viewMode, data.teachers, data.studentGroups, data.rooms, selectedId]);

  const teacherMap = new Map(data.teachers.map((t) => [t.id, t]));
  const groupMap = new Map(data.studentGroups.map((g) => [g.id, g]));
  const roomMap = new Map(data.rooms.map((r) => [r.id, r]));

  const handleGenerate = () => {
    const lockedSlots = slots.filter((s) => s.isLocked && s.type !== 'activity');
    const result = generateTimetable({
      teachers: data.teachers,
      subjects: data.subjects,
      studentGroups: data.studentGroups,
      rooms: data.rooms,
      assignments: semAssignments,
      lockedSlots,
    });
    setSlots(result.slots);
    setReport(result.validationReport);
    setToast('จัดตารางสอนอัตโนมัติเสร็จเรียบร้อย (กรุณากดบันทึกเพื่อเก็บลง Firestore)');
    setTimeout(() => setToast(''), 4000);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const currentReport =
        report ||
        validateTimetable(
          {
            teachers: data.teachers,
            subjects: data.subjects,
            studentGroups: data.studentGroups,
            rooms: data.rooms,
            assignments: semAssignments,
          },
          slots
        );
      const docToSave: TimetableDoc = {
        id: activeSemesterId,
        semesterId: activeSemesterId,
        status: 'draft',
        slots,
        validationReport: currentReport,
        updatedAt: new Date().toISOString(),
      };
      await saveTimetable(docToSave);
      setToast('บันทึกตารางสอนลง Cloud Firestore เรียบร้อยแล้ว!');
      setTimeout(() => setToast(''), 3000);
    } finally {
      setSaving(false);
    }
  };

  const updateSlotsAndValidate = (nextSlots: ScheduleSlot[]) => {
    setSlots(nextSlots);
    const nextReport = validateTimetable(
      {
        teachers: data.teachers,
        subjects: data.subjects,
        studentGroups: data.studentGroups,
        rooms: data.rooms,
        assignments: semAssignments,
      },
      nextSlots
    );
    setReport(nextReport);
  };

  const handleSlotUpdate = (updated: ScheduleSlot) => {
    const next = slots.map((s) => (s.id === updated.id ? updated : s));
    updateSlotsAndValidate(next);
    setEditingSlot(null);
  };

  const handleSlotDelete = (slotId: string) => {
    const next = slots.filter((s) => s.id !== slotId);
    updateSlotsAndValidate(next);
    setEditingSlot(null);
  };

  // Filter slots for the currently selected teacher / group / room
  const visibleSlots = slots.filter((s) => {
    if (viewMode === 'teacher') {
      return s.teacherId === selectedId || s.type === 'activity';
    }
    if (viewMode === 'group') {
      return s.groupIds.includes(selectedId);
    }
    if (viewMode === 'room') {
      return s.roomId === selectedId;
    }
    return false;
  });

  const selectedTeacher = viewMode === 'teacher' ? teacherMap.get(selectedId) : undefined;
  const selectedGroup = viewMode === 'group' ? groupMap.get(selectedId) : undefined;
  const selectedRoom = viewMode === 'room' ? roomMap.get(selectedId) : undefined;

  const handleExportExcel = () => {
    const entityLabel =
      selectedTeacher?.fullName || selectedGroup?.shortName || selectedRoom?.code || 'timetable';
    exportTimetableToExcel({
      title: data.institution?.name || 'วิทยาลัยเทคนิคระยอง',
      subtitle: `ตารางสอน ภาคเรียน ${semester ? `${semester.term}/${semester.academicYear}` : ''} — ${entityLabel}`,
      slots: visibleSlots,
      teachers: data.teachers,
      studentGroups: data.studentGroups,
      rooms: data.rooms,
      filename: `ตารางสอน_${entityLabel}`,
    });
  };

  return (
    <div className="space-y-4">
      {/* Controls bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">จัดตารางสอนและส่งออก</h2>
          <p className="text-sm text-slate-500">
            จันทร์–ศุกร์ 11 คาบ (08:30–19:30) • พักกลางวันคาบ 4/5 • กิจกรรมวันพุธ คาบ 8–9 • วิชา 5 คาบแบ่ง 3 เช้า + 2 บ่าย
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleGenerate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium shadow-sm"
          >
            <Sparkles className="w-4 h-4" /> จัดตารางสอนอัตโนมัติ
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-medium shadow-sm"
          >
            <Save className="w-4 h-4" /> {saving ? 'กำลังบันทึก...' : 'บันทึก'}
          </button>
          <button
            onClick={() => setPrintPreview(!printPreview)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-sm font-medium"
          >
            {printPreview ? <Edit3 className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            {printPreview ? 'กลับหน้าแก้ไข' : 'แบบฟอร์มพิมพ์'}
          </button>
          <button
            onClick={() => {
              setPrintPreview(true);
              setTimeout(() => window.print(), 150);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-medium"
          >
            <Printer className="w-4 h-4" /> พิมพ์ / PDF
          </button>
          <button
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-emerald-700 text-sm font-medium"
          >
            <FileSpreadsheet className="w-4 h-4" /> Excel
          </button>
        </div>
      </div>

      {toast && (
        <div className="no-print p-3 rounded-lg bg-blue-50 border border-blue-200 text-blue-800 text-sm">
          {toast}
        </div>
      )}

      {/* Validation summary */}
      {report && (
        <div className="no-print bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <div className="flex items-center gap-2 font-semibold">
              {report.hardViolations.length === 0 ? (
                <span className="inline-flex items-center gap-1.5 text-emerald-700">
                  <CheckCircle2 className="w-5 h-5" /> ผ่าน Hard Constraints ครบทุกเงื่อนไข
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-red-700">
                  <AlertTriangle className="w-5 h-5" /> พบข้อขัดข้องหลัก {report.hardViolations.length} รายการ
                </span>
              )}
            </div>
            <div className="text-xs text-slate-500">
              จัดลงตารางแล้ว {report.totalAssignedSlots}/{report.totalRequestedSlots} คาบ • Soft Warnings:{' '}
              {report.softWarnings.length}
            </div>
          </div>

          {report.hardViolations.length > 0 && (
            <ul className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3 space-y-1 max-h-36 overflow-y-auto">
              {report.hardViolations.map((v, idx) => (
                <li key={idx}>• {v.message}</li>
              ))}
            </ul>
          )}

          {report.softWarnings.length > 0 && (
            <ul className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3 space-y-1 max-h-28 overflow-y-auto">
              {report.softWarnings.map((v, idx) => (
                <li key={idx}>• {v.message}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* View mode & entity selector */}
      <div className="no-print flex flex-wrap items-center gap-3 bg-white p-3 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex rounded-lg bg-slate-100 p-1 text-sm">
          {(
            [
              { id: 'teacher', label: 'รายครูผู้สอน' },
              { id: 'group', label: 'รายกลุ่มเรียน' },
              { id: 'room', label: 'รายห้องเรียน' },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              onClick={() => setViewMode(m.id)}
              className={`px-3 py-1.5 rounded-md font-medium transition ${
                viewMode === m.id ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <select
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white min-w-[240px]"
        >
          {viewMode === 'teacher' &&
            data.teachers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.code} — {t.fullName}
              </option>
            ))}
          {viewMode === 'group' &&
            data.studentGroups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.shortName} — {g.name}
              </option>
            ))}
          {viewMode === 'room' &&
            data.rooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.code} — {r.name}
              </option>
            ))}
        </select>
      </div>

      {/* Print Template OR Interactive Editor */}
      {printPreview ? (
        <PrintableTimetable
          institution={data.institution}
          semester={semester}
          department={data.departments[0]}
          viewMode={viewMode}
          selectedTeacher={selectedTeacher}
          selectedGroup={selectedGroup}
          selectedRoom={selectedRoom}
          slots={visibleSlots}
          subjects={data.subjects}
          teachers={data.teachers}
          studentGroups={data.studentGroups}
          rooms={data.rooms}
        />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 overflow-x-auto">
          <div className="text-xs text-slate-500 mb-2">
            คลิกที่ช่องคาบเรียนเพื่อ <strong>ล็อกคาบ / ย้ายวัน-คาบ / เปลี่ยนห้อง / ลบคาบ</strong> (ระบบตรวจสอบ Conflict อัตโนมัติ)
          </div>
          <table className="w-full text-xs border-collapse min-w-[960px]">
            <thead>
              <tr className="bg-slate-50">
                <th className="border border-slate-200 p-2 w-24">วัน / คาบ</th>
                {PERIODS.map((p) => (
                  <th
                    key={p.period}
                    className={`border border-slate-200 p-1.5 text-center ${
                      p.period === 4 || p.period === 5 ? 'bg-emerald-50/50' : ''
                    }`}
                  >
                    <div className="font-bold text-slate-800">คาบ {p.period}</div>
                    <div className="text-[10px] font-normal text-slate-400">{p.label}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {DAYS.map((d) => (
                <tr key={d.index}>
                  <td className="border border-slate-200 p-2 font-semibold text-slate-700 bg-slate-50 text-center">
                    {d.name}
                  </td>
                  {PERIODS.map((p) => {
                    const cellSlots = visibleSlots.filter(
                      (s) => s.day === d.index && s.period === p.period
                    );
                    const isUnavail =
                      viewMode === 'teacher' &&
                      selectedTeacher?.unavailableSlots?.some(
                        (u) => u.day === d.index && u.period === p.period
                      );

                    return (
                      <td
                        key={p.period}
                        className={`border border-slate-200 p-1 align-top h-20 w-[8%] ${
                          isUnavail ? 'bg-rose-50/60' : ''
                        }`}
                      >
                        {cellSlots.map((s) => {
                          const roomCode = s.roomId ? roomMap.get(s.roomId)?.code : '';
                          const gText = s.groupIds
                            .map((gid) => groupMap.get(gid)?.shortName || '')
                            .filter(Boolean)
                            .join(', ');
                          const tText = s.teacherId ? teacherMap.get(s.teacherId)?.fullName : '';
                          return (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => s.type !== 'activity' && setEditingSlot({ ...s })}
                              className={`w-full text-left p-1.5 rounded-lg border text-[11px] leading-tight transition mb-1 ${
                                s.type === 'activity'
                                  ? 'bg-amber-50 border-amber-300 text-amber-900 cursor-default'
                                  : s.type === 'homeroom'
                                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900 hover:bg-emerald-100'
                                  : 'bg-blue-50 border-blue-200 text-blue-950 hover:bg-blue-100'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="font-bold font-mono text-[10px]">
                                  {s.subjectCode}
                                </span>
                                {s.isLocked && <Lock className="w-3 h-3 text-slate-500 shrink-0" />}
                              </div>
                              {roomCode && (
                                <div className="text-[10px] font-semibold text-indigo-700">
                                  {roomCode}
                                </div>
                              )}
                              {viewMode !== 'group' && gText && (
                                <div className="text-[10px] text-slate-600 truncate">{gText}</div>
                              )}
                              {viewMode !== 'teacher' && tText && (
                                <div className="text-[10px] text-slate-600 truncate">{tText}</div>
                              )}
                            </button>
                          );
                        })}
                        {cellSlots.length === 0 && isUnavail && (
                          <div className="text-[10px] text-rose-400 text-center pt-5">ไม่สะดวก</div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Manual Slot Edit Modal */}
      {editingSlot && (
        <div className="no-print fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900">แก้ไขคาบเรียน</h3>
              <button onClick={() => setEditingSlot(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-sm bg-slate-50 p-3 rounded-lg">
              <div className="font-mono text-xs text-slate-500">{editingSlot.subjectCode}</div>
              <div className="font-semibold text-slate-900">{editingSlot.subjectName}</div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">วัน</label>
                <select
                  value={editingSlot.day}
                  onChange={(e) =>
                    setEditingSlot({ ...editingSlot, day: Number(e.target.value) as DayIndex })
                  }
                  className="w-full px-3 py-2 border rounded-lg text-sm bg-white"
                >
                  {DAYS.map((d) => (
                    <option key={d.index} value={d.index}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">คาบที่</label>
                <select
                  value={editingSlot.period}
                  onChange={(e) =>
                    setEditingSlot({ ...editingSlot, period: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 border rounded-lg text-sm bg-white"
                >
                  {PERIODS.map((p) => (
                    <option key={p.period} value={p.period}>
                      คาบ {p.period} ({p.label})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">ห้องเรียน</label>
              <select
                value={editingSlot.roomId || ''}
                onChange={(e) =>
                  setEditingSlot({ ...editingSlot, roomId: e.target.value || undefined })
                }
                className="w-full px-3 py-2 border rounded-lg text-sm bg-white"
              >
                <option value="">-- ไม่ระบุ --</option>
                {data.rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.code} — {r.name}
                  </option>
                ))}
              </select>
            </div>

            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={!!editingSlot.isLocked}
                onChange={(e) => setEditingSlot({ ...editingSlot, isLocked: e.target.checked })}
              />
              {editingSlot.isLocked ? (
                <span className="inline-flex items-center gap-1 text-blue-700 font-medium">
                  <Lock className="w-4 h-4" /> ล็อกคาบนี้ (ไม่เปลี่ยนเมื่อกดจัดตารางใหม่)
                </span>
              ) : (
                <span className="inline-flex items-center gap-1">
                  <Unlock className="w-4 h-4" /> ล็อกคาบนี้ไว้
                </span>
              )}
            </label>

            <div className="flex items-center justify-between pt-2 border-t">
              <button
                type="button"
                onClick={() => handleSlotDelete(editingSlot.id)}
                className="inline-flex items-center gap-1 text-sm text-red-600 hover:text-red-800"
              >
                <Trash2 className="w-4 h-4" /> ลบคาบนี้
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditingSlot(null)}
                  className="px-3 py-2 text-sm bg-slate-100 rounded-lg"
                >
                  ยกเลิก
                </button>
                <button
                  type="button"
                  onClick={() => handleSlotUpdate(editingSlot)}
                  className="px-4 py-2 text-sm bg-blue-700 text-white rounded-lg font-medium"
                >
                  อัปเดตคาบ
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
