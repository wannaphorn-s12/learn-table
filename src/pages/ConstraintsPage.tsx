import React, { useState } from 'react';
import { Sliders, Ban, Home, Save, Trash2 } from 'lucide-react';
import { AppDataBundle, COLLECTIONS, saveDocument } from '../services/firestoreService';
import { ACTIVITY_DAY, ACTIVITY_PERIODS, DAYS, PERIODS } from '../constants/schedule';
import { DayIndex, HomeroomPref, Teacher, TimeSlotRef } from '../types';

export const ConstraintsPage: React.FC<{ data: AppDataBundle }> = ({ data }) => {
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>(data.teachers[0]?.id || '');
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  const teacher: Teacher | undefined =
    data.teachers.find((t) => t.id === selectedTeacherId) || data.teachers[0];

  const [localUnavail, setLocalUnavail] = useState<TimeSlotRef[] | null>(null);
  const [localHomeroom, setLocalHomeroom] = useState<HomeroomPref | null | undefined>(undefined);

  const currentUnavail = localUnavail ?? teacher?.unavailableSlots ?? [];
  const currentHomeroom = localHomeroom !== undefined ? localHomeroom : teacher?.homeroom ?? null;

  const selectTeacher = (id: string) => {
    setSelectedTeacherId(id);
    setLocalUnavail(null);
    setLocalHomeroom(undefined);
    setSavedToast(false);
  };

  const isUnavailable = (day: DayIndex, period: number) =>
    currentUnavail.some((s) => s.day === day && s.period === period);

  const toggleSlot = (day: DayIndex, period: number) => {
    if (isUnavailable(day, period)) {
      setLocalUnavail(currentUnavail.filter((s) => !(s.day === day && s.period === period)));
    } else {
      setLocalUnavail([...currentUnavail, { day, period }]);
    }
  };

  const toggleEntireDay = (day: DayIndex) => {
    const allInDay = PERIODS.every((p) => isUnavailable(day, p.period));
    if (allInDay) {
      setLocalUnavail(currentUnavail.filter((s) => s.day !== day));
    } else {
      const others = currentUnavail.filter((s) => s.day !== day);
      setLocalUnavail([...others, ...PERIODS.map((p) => ({ day, period: p.period }))]);
    }
  };

  const handleSave = async () => {
    if (!teacher) return;
    setSaving(true);
    try {
      await saveDocument(COLLECTIONS.teachers, {
        ...teacher,
        unavailableSlots: currentUnavail,
        homeroom: currentHomeroom,
      });
      setLocalUnavail(null);
      setLocalHomeroom(undefined);
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Sliders className="w-6 h-6 text-blue-700" />
          ตั้งค่าเงื่อนไขรอง (Soft Constraints)
        </h2>
        <p className="text-sm text-slate-500 mt-0.5">
          กำหนดช่วงเวลาที่ครูไม่สะดวกสอน และกำหนดคาบ Home Room (1 คาบ) — ระบบจะพยายามจัดให้ตรงความต้องการมากที่สุด
        </p>
      </div>

      {!teacher ? (
        <div className="bg-white rounded-xl border p-8 text-center text-slate-500">
          ยังไม่มีข้อมูลครูผู้สอน กรุณาเพิ่มข้อมูลครูหรือนำเข้าข้อมูลตั้งต้นก่อน
        </div>
      ) : (
        <div className="grid lg:grid-cols-4 gap-5">
          {/* Teacher list */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-3 space-y-1">
            <div className="text-xs font-semibold text-slate-500 px-2 py-1">เลือกครูผู้สอน</div>
            {data.teachers.map((t) => {
              const active = t.id === teacher.id;
              return (
                <button
                  key={t.id}
                  onClick={() => selectTeacher(t.id)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm transition ${
                    active ? 'bg-blue-700 text-white font-medium' : 'hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  <div>{t.fullName}</div>
                  <div className={`text-[11px] ${active ? 'text-blue-100' : 'text-slate-400'}`}>
                    ไม่สะดวก {t.unavailableSlots?.length || 0} คาบ
                    {t.homeroom ? ' • มี Home Room' : ''}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right editor */}
          <div className="lg:col-span-3 space-y-5">
            {/* Unavailable slots grid */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-slate-900 flex items-center gap-2">
                    <Ban className="w-4 h-4 text-rose-600" />
                    ช่วงเวลาที่ต้องการไม่สอน: {teacher.fullName}
                  </h3>
                  <p className="text-xs text-slate-500">
                    คลิกที่ช่องเพื่อระบุว่าไม่สะดวกสอน (สีแดง) หรือคลิกที่ชื่อวันเพื่อเลือกทั้งวัน
                  </p>
                </div>
                <span className="text-xs text-slate-500">เลือกไว้ {currentUnavail.length} คาบ</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50">
                      <th className="border border-slate-200 p-2 text-left">วัน / คาบ</th>
                      {PERIODS.map((p) => (
                        <th key={p.period} className="border border-slate-200 p-1.5 text-center min-w-[54px]">
                          <div className="font-semibold">คาบ {p.period}</div>
                          <div className="text-[10px] font-normal text-slate-400">{p.start}</div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {DAYS.map((d) => (
                      <tr key={d.index}>
                        <td className="border border-slate-200 p-2 font-medium whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => toggleEntireDay(d.index)}
                            className="hover:text-blue-700 underline decoration-dotted"
                          >
                            {d.name}
                          </button>
                        </td>
                        {PERIODS.map((p) => {
                          const isActivity =
                            d.index === ACTIVITY_DAY &&
                            (ACTIVITY_PERIODS as readonly number[]).includes(p.period);
                          const blocked = isUnavailable(d.index, p.period);
                          return (
                            <td key={p.period} className="border border-slate-200 p-1 text-center">
                              {isActivity ? (
                                <span className="block py-1.5 rounded bg-amber-50 text-amber-700 text-[10px] font-medium">
                                  กิจกรรม
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => toggleSlot(d.index, p.period)}
                                  className={`w-full py-1.5 rounded text-[11px] font-medium transition ${
                                    blocked
                                      ? 'bg-rose-500 text-white hover:bg-rose-600'
                                      : 'bg-slate-50 text-slate-400 hover:bg-slate-200'
                                  }`}
                                >
                                  {blocked ? 'ไม่สอน' : 'ว่าง'}
                                </button>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Homeroom setting */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-slate-900 flex items-center gap-2">
                  <Home className="w-4 h-4 text-emerald-600" />
                  กำหนดคาบ Home Room (1 คาบ)
                </h3>
                {currentHomeroom && (
                  <button
                    type="button"
                    onClick={() => setLocalHomeroom(null)}
                    className="text-xs text-red-600 hover:underline inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> ยกเลิกคาบ Home Room
                  </button>
                )}
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">กลุ่มเรียนที่ปรึกษา</label>
                  <select
                    value={currentHomeroom?.groupId || ''}
                    onChange={(e) => {
                      if (!e.target.value) {
                        setLocalHomeroom(null);
                      } else {
                        setLocalHomeroom({
                          day: currentHomeroom?.day ?? 0,
                          period: currentHomeroom?.period ?? 1,
                          groupId: e.target.value,
                        });
                      }
                    }}
                    className="w-full px-3 py-2 border rounded-lg text-sm bg-white"
                  >
                    <option value="">-- ไม่กำหนด --</option>
                    {data.studentGroups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.shortName} ({g.name})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">วัน</label>
                  <select
                    disabled={!currentHomeroom}
                    value={currentHomeroom?.day ?? 0}
                    onChange={(e) =>
                      currentHomeroom &&
                      setLocalHomeroom({ ...currentHomeroom, day: Number(e.target.value) as DayIndex })
                    }
                    className="w-full px-3 py-2 border rounded-lg text-sm bg-white disabled:bg-slate-100"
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
                    disabled={!currentHomeroom}
                    value={currentHomeroom?.period ?? 1}
                    onChange={(e) =>
                      currentHomeroom &&
                      setLocalHomeroom({ ...currentHomeroom, period: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 border rounded-lg text-sm bg-white disabled:bg-slate-100"
                  >
                    {PERIODS.map((p) => (
                      <option key={p.period} value={p.period}>
                        คาบ {p.period} ({p.label})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={handleSave}
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium rounded-lg shadow-sm"
              >
                <Save className="w-4 h-4" />
                {saving ? 'กำลังบันทึก...' : 'บันทึกเงื่อนไขของครูท่านนี้'}
              </button>
              {savedToast && (
                <span className="text-sm text-emerald-600 font-medium">บันทึกเรียบร้อยแล้ว!</span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
