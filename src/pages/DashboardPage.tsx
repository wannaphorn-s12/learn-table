import React, { useState } from 'react';
import {
  Users,
  BookOpen,
  GraduationCap,
  DoorOpen,
  Database,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  CalendarRange,
} from 'lucide-react';
import { AppDataBundle, seedInitialData } from '../services/firestoreService';

interface Props {
  data: AppDataBundle;
  activeSemesterId: string;
  onNavigate: (tab: string) => void;
}

export const DashboardPage: React.FC<Props> = ({ data, activeSemesterId, onNavigate }) => {
  const [seeding, setSeeding] = useState(false);
  const [seedMessage, setSeedMessage] = useState('');

  const semAssignments = data.assignments.filter((a) => a.semesterId === activeSemesterId);
  const activeTimetable = data.timetables.find((t) => t.semesterId === activeSemesterId);

  const teacherLoads = data.teachers.map((t) => {
    const classPeriods = semAssignments
      .filter((a) => a.teacherId === t.id)
      .reduce((sum, a) => sum + a.periodsPerWeek, 0);
    const homeroomPeriods = t.homeroom ? 1 : 0;
    const total = classPeriods + homeroomPeriods;
    const status =
      total === 0
        ? 'empty'
        : total < t.minPeriods
        ? 'under'
        : total > t.maxPeriods
        ? 'over'
        : 'ok';
    return { teacher: t, classPeriods, homeroomPeriods, total, status };
  });

  const handleSeed = async () => {
    if (
      !window.confirm(
        'ต้องการนำเข้าข้อมูลตั้งต้นจากไฟล์ Excel (วิทยาลัยเทคนิคระยอง ภาคเรียน 2/2569) ลง Firestore หรือไม่?'
      )
    ) {
      return;
    }
    setSeeding(true);
    setSeedMessage('');
    try {
      await seedInitialData();
      setSeedMessage('นำเข้าข้อมูลตั้งต้นลง Cloud Firestore เรียบร้อยแล้ว!');
    } catch (err) {
      console.error(err);
      setSeedMessage(
        'นำเข้าไม่สำเร็จ: กรุณาตรวจสอบว่าได้เปิดใช้งาน Cloud Firestore และตั้งค่า Security Rules แล้ว'
      );
    } finally {
      setSeeding(false);
    }
  };

  const stats = [
    { label: 'ครูผู้สอน', value: data.teachers.length, icon: Users, color: 'bg-blue-50 text-blue-700' },
    { label: 'รายวิชา', value: data.subjects.length, icon: BookOpen, color: 'bg-indigo-50 text-indigo-700' },
    { label: 'กลุ่มเรียน', value: data.studentGroups.length, icon: GraduationCap, color: 'bg-emerald-50 text-emerald-700' },
    { label: 'ห้องเรียน', value: data.rooms.length, icon: DoorOpen, color: 'bg-amber-50 text-amber-700' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            ภาพรวมระบบจัดตารางสอน
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            {data.institution?.name || 'ยังไม่ได้ตั้งค่าสถานศึกษา'} • ตรวจสอบภาระงานสอนและเงื่อนไขก่อนจัดตาราง
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleSeed}
            disabled={seeding}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-medium shadow-sm transition"
          >
            <Database className="w-4 h-4" />
            {seeding ? 'กำลังนำเข้า...' : 'นำเข้าข้อมูลตั้งต้น (Excel)'}
          </button>
          <button
            onClick={() => onNavigate('timetable')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium shadow-sm transition"
          >
            <Sparkles className="w-4 h-4" />
            ไปหน้าจัดตารางสอน
          </button>
        </div>
      </div>

      {seedMessage && (
        <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 text-blue-800 text-sm">
          {seedMessage}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <div key={s.label} className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4 shadow-sm">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${s.color}`}>
              <s.icon className="w-6 h-6" />
            </div>
            <div>
              <div className="text-2xl font-bold text-slate-900">{s.value}</div>
              <div className="text-sm text-slate-500">{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Timetable summary status */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-slate-900 flex items-center gap-2">
            <CalendarRange className="w-5 h-5 text-blue-600" />
            สถานะตารางสอนภาคเรียนปัจจุบัน
          </h3>
          <span className="text-xs px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
            มอบหมายทั้งหมด {semAssignments.length} รายการ
          </span>
        </div>

        {activeTimetable ? (
          <div className="grid sm:grid-cols-3 gap-4 text-sm">
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-slate-500">คาบที่จัดลงตารางแล้ว</div>
              <div className="text-xl font-bold text-slate-900 mt-1">
                {activeTimetable.validationReport.totalAssignedSlots} /{' '}
                {activeTimetable.validationReport.totalRequestedSlots} คาบ
              </div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-slate-500">Hard Constraint Violations</div>
              <div
                className={`text-xl font-bold mt-1 ${
                  activeTimetable.validationReport.hardViolations.length === 0
                    ? 'text-emerald-600'
                    : 'text-red-600'
                }`}
              >
                {activeTimetable.validationReport.hardViolations.length} รายการ
              </div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-slate-500">Soft Constraint Warnings</div>
              <div className="text-xl font-bold text-amber-600 mt-1">
                {activeTimetable.validationReport.softWarnings.length} รายการ
              </div>
            </div>
          </div>
        ) : (
          <p className="text-sm text-slate-500">
            ยังไม่มีตารางสอนสำหรับภาคเรียนนี้ กดที่เมนู <strong>จัดตารางสอน</strong> เพื่อสร้างตารางอัตโนมัติ
          </p>
        )}
      </div>

      {/* Teacher workload table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-slate-900">สรุปภาระงานสอนรายบุคคล (เทียบเกณฑ์เงื่อนไขพิเศษ)</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              เกณฑ์ขั้นต่ำอ้างอิงตามตำแหน่ง/ระดับชั้น (ปวช. 18, ปวส. 15, หน.แผนก/หน.งาน ปวช. 12 / ปวส. 10) และสูงสุด 50 คาบ/สัปดาห์
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="text-left px-4 py-2.5 font-medium">รหัส</th>
                <th className="text-left px-4 py-2.5 font-medium">ชื่อ-สกุล</th>
                <th className="text-left px-4 py-2.5 font-medium">เกณฑ์ขั้นต่ำ-สูงสุด</th>
                <th className="text-right px-4 py-2.5 font-medium">คาบที่มอบหมาย</th>
                <th className="text-center px-4 py-2.5 font-medium">สถานะ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {teacherLoads.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                    ยังไม่มีข้อมูลครู กดปุ่ม &ldquo;นำเข้าข้อมูลตั้งต้น (Excel)&rdquo; ด้านบนเพื่อเริ่มต้น
                  </td>
                </tr>
              ) : (
                teacherLoads.map(({ teacher, total, status }) => (
                  <tr key={teacher.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 font-mono text-xs text-slate-500">{teacher.code}</td>
                    <td className="px-4 py-2.5">
                      <div className="font-medium text-slate-900">{teacher.fullName}</div>
                      {teacher.position && (
                        <div className="text-xs text-slate-500">{teacher.position}</div>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">
                      {teacher.minPeriods} – {teacher.maxPeriods} คาบ
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold">{total} คาบ</td>
                    <td className="px-4 py-2.5 text-center">
                      {status === 'ok' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" /> ผ่านเกณฑ์
                        </span>
                      )}
                      {status === 'under' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700">
                          <AlertTriangle className="w-3.5 h-3.5" /> ต่ำกว่าเกณฑ์ ({teacher.minPeriods})
                        </span>
                      )}
                      {status === 'over' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-50 text-red-700">
                          <AlertTriangle className="w-3.5 h-3.5" /> เกิน {teacher.maxPeriods} คาบ
                        </span>
                      )}
                      {status === 'empty' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-500">
                          ยังไม่มีวิชาสอน
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
