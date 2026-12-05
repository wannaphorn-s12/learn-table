import React, { useState } from 'react';
import { Plus, Trash2, Pencil, Save, X, Filter } from 'lucide-react';
import {
  AppDataBundle,
  COLLECTIONS,
  generateId,
  removeDocument,
  saveDocument,
} from '../services/firestoreService';
import { TeachingAssignment } from '../types';

interface Props {
  data: AppDataBundle;
  activeSemesterId: string;
}

export const AssignmentsPage: React.FC<Props> = ({ data, activeSemesterId }) => {
  const [filterTeacher, setFilterTeacher] = useState('');
  const [editing, setEditing] = useState<TeachingAssignment | null>(null);
  const [subjectId, setSubjectId] = useState('');
  const [teacherId, setTeacherId] = useState('');
  const [groupIds, setGroupIds] = useState<string[]>([]);
  const [periodsPerWeek, setPeriodsPerWeek] = useState(3);
  const [preferredRoomId, setPreferredRoomId] = useState('');

  const semAssignments = data.assignments.filter((a) => a.semesterId === activeSemesterId);
  const filtered = filterTeacher
    ? semAssignments.filter((a) => a.teacherId === filterTeacher)
    : semAssignments;

  const subjectMap = new Map(data.subjects.map((s) => [s.id, s]));
  const teacherMap = new Map(data.teachers.map((t) => [t.id, t]));
  const groupMap = new Map(data.studentGroups.map((g) => [g.id, g]));
  const roomMap = new Map(data.rooms.map((r) => [r.id, r]));

  const openNew = () => {
    const firstSub = data.subjects[0];
    setEditing({
      id: generateId('asg'),
      semesterId: activeSemesterId,
      subjectId: firstSub?.id || '',
      teacherId: data.teachers[0]?.id || '',
      groupIds: [],
      periodsPerWeek: firstSub?.totalPeriods || 3,
      preferredRoomId: '',
    });
    setSubjectId(firstSub?.id || '');
    setTeacherId(data.teachers[0]?.id || '');
    setGroupIds([]);
    setPeriodsPerWeek(firstSub?.totalPeriods || 3);
    setPreferredRoomId('');
  };

  const openEdit = (a: TeachingAssignment) => {
    setEditing(a);
    setSubjectId(a.subjectId);
    setTeacherId(a.teacherId);
    setGroupIds(a.groupIds);
    setPeriodsPerWeek(a.periodsPerWeek);
    setPreferredRoomId(a.preferredRoomId || '');
  };

  const toggleGroup = (gid: string) => {
    setGroupIds((prev) => (prev.includes(gid) ? prev.filter((x) => x !== gid) : [...prev, gid]));
  };

  const handleSubjectChange = (newSubId: string) => {
    setSubjectId(newSubId);
    const sub = subjectMap.get(newSubId);
    if (sub) setPeriodsPerWeek(sub.totalPeriods);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !subjectId || !teacherId || groupIds.length === 0) {
      alert('กรุณาเลือกรายวิชา ครูผู้สอน และกลุ่มเรียนอย่างน้อย 1 กลุ่ม');
      return;
    }
    await saveDocument(COLLECTIONS.teachingAssignments, {
      id: editing.id,
      semesterId: activeSemesterId,
      subjectId,
      teacherId,
      groupIds,
      periodsPerWeek: Number(periodsPerWeek),
      preferredRoomId: preferredRoomId || undefined,
    });
    setEditing(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">มอบหมายรายวิชาสอน</h2>
          <p className="text-sm text-slate-500">
            จับคู่รายวิชา ครูผู้สอน กลุ่มเรียน (เลือกหลายกลุ่มเพื่อเรียนรวมได้) และห้องเรียน
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-sm">
            <Filter className="w-4 h-4 text-slate-400" />
            <select
              value={filterTeacher}
              onChange={(e) => setFilterTeacher(e.target.value)}
              className="bg-transparent outline-none text-sm"
            >
              <option value="">ครูทุกคน ({semAssignments.length})</option>
              {data.teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.fullName}
                </option>
              ))}
            </select>
          </div>
          <button
            onClick={openNew}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium rounded-lg shadow-sm"
          >
            <Plus className="w-4 h-4" /> เพิ่มการมอบหมายวิชา
          </button>
        </div>
      </div>

      {editing && (
        <form onSubmit={handleSave} className="bg-white border border-blue-200 rounded-xl p-5 shadow-sm space-y-4">
          <h3 className="font-semibold text-blue-900">รายละเอียดการมอบหมายรายวิชา</h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1">รายวิชา</label>
              <select
                required
                value={subjectId}
                onChange={(e) => handleSubjectChange(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg text-sm bg-white"
              >
                <option value="">-- เลือกรายวิชา --</option>
                {data.subjects
                  .slice()
                  .sort((a, b) => a.code.localeCompare(b.code))
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code} {s.name} ({s.totalPeriods} ชม.)
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">ครูผู้สอน</label>
              <select
                required
                value={teacherId}
                onChange={(e) => setTeacherId(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg text-sm bg-white"
              >
                <option value="">-- เลือกครูผู้สอน --</option>
                {data.teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.fullName}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">คาบ/สัปดาห์</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={periodsPerWeek}
                  onChange={(e) => setPeriodsPerWeek(Number(e.target.value))}
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">ห้องเรียน (แนะนำ)</label>
                <select
                  value={preferredRoomId}
                  onChange={(e) => setPreferredRoomId(e.target.value)}
                  className="w-full px-2 py-2 border rounded-lg text-sm bg-white"
                >
                  <option value="">จัดอัตโนมัติ</option>
                  {data.rooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.code}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">
              กลุ่มเรียน (คลิกเลือกได้มากกว่า 1 กลุ่มกรณีเรียนรวม)
            </label>
            <div className="flex flex-wrap gap-2">
              {data.studentGroups
                .slice()
                .sort((a, b) => a.code.localeCompare(b.code))
                .map((g) => {
                  const selected = groupIds.includes(g.id);
                  return (
                    <button
                      type="button"
                      key={g.id}
                      onClick={() => toggleGroup(g.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                        selected
                          ? 'bg-blue-700 text-white border-blue-700'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {g.shortName}
                    </button>
                  );
                })}
            </div>
          </div>

          <div className="flex gap-2">
            <button type="submit" className="px-4 py-2 bg-blue-700 text-white text-sm rounded-lg inline-flex items-center gap-1.5">
              <Save className="w-4 h-4" /> บันทึก
            </button>
            <button type="button" onClick={() => setEditing(null)} className="px-3 py-2 bg-slate-200 text-slate-700 text-sm rounded-lg inline-flex items-center gap-1">
              <X className="w-4 h-4" /> ยกเลิก
            </button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="text-left px-4 py-2.5">รายวิชา</th>
                <th className="text-left px-4 py-2.5">กลุ่มเรียน</th>
                <th className="text-left px-4 py-2.5">ครูผู้สอน</th>
                <th className="text-center px-4 py-2.5">ห้อง</th>
                <th className="text-center px-4 py-2.5">คาบ/สัปดาห์</th>
                <th className="text-right px-4 py-2.5">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                    ยังไม่มีรายการมอบหมายวิชาในภาคเรียนนี้
                  </td>
                </tr>
              ) : (
                filtered.map((a) => {
                  const sub = subjectMap.get(a.subjectId);
                  const teacher = teacherMap.get(a.teacherId);
                  const room = a.preferredRoomId ? roomMap.get(a.preferredRoomId) : null;
                  return (
                    <tr key={a.id} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5">
                        <div className="font-mono text-xs text-slate-500">{sub?.code || '-'}</div>
                        <div className="font-medium text-slate-900">{sub?.name || a.subjectId}</div>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex flex-wrap gap-1">
                          {a.groupIds.map((gid) => (
                            <span
                              key={gid}
                              className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-xs font-medium"
                            >
                              {groupMap.get(gid)?.shortName || gid}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-slate-800">{teacher?.fullName || '-'}</td>
                      <td className="px-4 py-2.5 text-center font-mono text-xs">
                        {room?.code || 'อัตโนมัติ'}
                      </td>
                      <td className="px-4 py-2.5 text-center font-semibold">
                        {a.periodsPerWeek}
                        {a.periodsPerWeek === 5 && (
                          <span className="block text-[10px] text-slate-400 font-normal">3 เช้า + 2 บ่าย</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-right space-x-2">
                        <button onClick={() => openEdit(a)} className="text-blue-600"><Pencil className="w-4 h-4 inline" /></button>
                        <button
                          onClick={() =>
                            window.confirm('ลบรายการมอบหมายนี้?') &&
                            removeDocument(COLLECTIONS.teachingAssignments, a.id)
                          }
                          className="text-red-600"
                        >
                          <Trash2 className="w-4 h-4 inline" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
