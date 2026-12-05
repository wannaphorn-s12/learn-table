import React, { useState, useEffect } from 'react';
import {
  Building2,
  Calendar,
  Layers,
  Users,
  BookOpen,
  GraduationCap,
  DoorOpen,
  Plus,
  Pencil,
  Trash2,
  Save,
  X,
  Search,
} from 'lucide-react';
import {
  AppDataBundle,
  COLLECTIONS,
  generateId,
  removeDocument,
  saveDocument,
  saveInstitution,
} from '../services/firestoreService';
import {
  Department,
  EducationLevel,
  Institution,
  Room,
  RoomType,
  Semester,
  StudentGroup,
  Subject,
  Teacher,
  TeachingLevelType,
} from '../types';
import { getRecommendedMinPeriods, MAX_TEACHER_PERIODS } from '../constants/schedule';

type SubTab =
  | 'institution'
  | 'semesters'
  | 'departments'
  | 'teachers'
  | 'subjects'
  | 'groups'
  | 'rooms';

const SUB_TABS: { id: SubTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'institution', label: 'สถานศึกษา', icon: Building2 },
  { id: 'semesters', label: 'ภาคเรียน', icon: Calendar },
  { id: 'departments', label: 'แผนกวิชา', icon: Layers },
  { id: 'teachers', label: 'ครูผู้สอน', icon: Users },
  { id: 'subjects', label: 'รายวิชา', icon: BookOpen },
  { id: 'groups', label: 'กลุ่มเรียน', icon: GraduationCap },
  { id: 'rooms', label: 'ห้องเรียน', icon: DoorOpen },
];

export const MasterDataPage: React.FC<{ data: AppDataBundle }> = ({ data }) => {
  const [subTab, setSubTab] = useState<SubTab>('teachers');
  const [search, setSearch] = useState('');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">จัดการข้อมูลพื้นฐาน (CRUD)</h2>
          <p className="text-sm text-slate-500">
            ข้อมูลทั้ง 7 หมวดถูกบันทึกแบบ Real-time ลง Cloud Firestore
          </p>
        </div>
        {subTab !== 'institution' && (
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ค้นหา..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
        )}
      </div>

      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-1.5 bg-white p-1.5 rounded-xl border border-slate-200 shadow-sm">
        {SUB_TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => { setSubTab(t.id); setSearch(''); }}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition ${
              subTab === t.id
                ? 'bg-blue-700 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <t.icon className="w-4 h-4" />
            {t.label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
        {subTab === 'institution' && <InstitutionEditor institution={data.institution} />}
        {subTab === 'semesters' && <SemestersCrud items={data.semesters} search={search} />}
        {subTab === 'departments' && <DepartmentsCrud items={data.departments} search={search} />}
        {subTab === 'teachers' && (
          <TeachersCrud items={data.teachers} departments={data.departments} search={search} />
        )}
        {subTab === 'subjects' && <SubjectsCrud items={data.subjects} search={search} />}
        {subTab === 'groups' && (
          <GroupsCrud items={data.studentGroups} departments={data.departments} search={search} />
        )}
        {subTab === 'rooms' && (
          <RoomsCrud items={data.rooms} departments={data.departments} search={search} />
        )}
      </div>
    </div>
  );
};

/* ---------- 1. Institution ---------- */
const InstitutionEditor: React.FC<{ institution: Institution | null }> = ({ institution }) => {
  const [name, setName] = useState(institution?.name || 'วิทยาลัยเทคนิคระยอง');
  const [logoUrl, setLogoUrl] = useState(institution?.logoUrl || '');
  const [signatories, setSignatories] = useState(
    institution?.signatories?.length
      ? institution.signatories
      : [
          { role: 'หัวหน้าแผนกวิชา', name: '' },
          { role: 'หัวหน้างานพัฒนาหลักสูตรฯ', name: '' },
          { role: 'รองผู้อำนวยการฝ่ายวิชาการ', name: '' },
          { role: 'ผู้อำนวยการ', name: '' },
        ]
  );
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (institution) {
      setName(institution.name);
      setLogoUrl(institution.logoUrl || '');
      if (institution.signatories?.length) setSignatories(institution.signatories);
    }
  }, [institution]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveInstitution({ id: 'default', name: name.trim(), logoUrl: logoUrl.trim(), signatories });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <form onSubmit={handleSave} className="space-y-5 max-w-2xl">
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">ชื่อสถานศึกษา</label>
        <input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          URL โลโก้สถานศึกษา (ไม่บังคับ — แสดงบนหัวตารางพิมพ์)
        </label>
        <input
          value={logoUrl}
          onChange={(e) => setLogoUrl(e.target.value)}
          placeholder="https://..."
          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
        />
      </div>

      <div>
        <h4 className="text-sm font-semibold text-slate-800 mb-2">ผู้ลงนามท้ายตารางสอน (4 ตำแหน่ง)</h4>
        <div className="space-y-2">
          {signatories.map((sig, idx) => (
            <div key={idx} className="grid sm:grid-cols-2 gap-2">
              <input
                value={sig.role}
                onChange={(e) => {
                  const next = [...signatories];
                  next[idx] = { ...next[idx], role: e.target.value };
                  setSignatories(next);
                }}
                placeholder="ตำแหน่ง"
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <input
                value={sig.name}
                onChange={(e) => {
                  const next = [...signatories];
                  next[idx] = { ...next[idx], name: e.target.value };
                  setSignatories(next);
                }}
                placeholder="ชื่อ-สกุล"
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium rounded-lg"
        >
          <Save className="w-4 h-4" /> บันทึกข้อมูลสถานศึกษา
        </button>
        {saved && <span className="text-sm text-emerald-600 font-medium">บันทึกเรียบร้อยแล้ว!</span>}
      </div>
    </form>
  );
};

/* ---------- 2. Semesters ---------- */
const SemestersCrud: React.FC<{ items: Semester[]; search: string }> = ({ items, search }) => {
  const [editing, setEditing] = useState<Semester | null>(null);
  const [term, setTerm] = useState(1);
  const [academicYear, setAcademicYear] = useState('2569');
  const [isActive, setIsActive] = useState(false);

  const filtered = items.filter((s) => `${s.term}/${s.academicYear}`.includes(search));

  const openNew = () => {
    setEditing({ id: generateId('sem'), term: 1, academicYear: '2569', isActive: false });
    setTerm(1);
    setAcademicYear('2569');
    setIsActive(false);
  };

  const openEdit = (s: Semester) => {
    setEditing(s);
    setTerm(s.term);
    setAcademicYear(s.academicYear);
    setIsActive(s.isActive);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    await saveDocument(COLLECTIONS.semesters, {
      id: editing.id,
      term: Number(term),
      academicYear: academicYear.trim(),
      isActive,
    });
    setEditing(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="font-semibold text-slate-800">รายการภาคเรียน ({filtered.length})</h3>
        <button onClick={openNew} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-700 text-white text-sm rounded-lg">
          <Plus className="w-4 h-4" /> เพิ่มภาคเรียน
        </button>
      </div>

      {editing && (
        <form onSubmit={handleSave} className="p-4 bg-slate-50 border border-slate-200 rounded-xl grid sm:grid-cols-4 gap-3 items-end">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">ภาคเรียนที่</label>
            <select value={term} onChange={(e) => setTerm(Number(e.target.value))} className="w-full px-3 py-2 border rounded-lg text-sm bg-white">
              <option value={1}>1</option>
              <option value={2}>2</option>
              <option value={3}>3 (ฤดูร้อน)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">ปีการศึกษา</label>
            <input required value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm bg-white" />
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700 py-2">
            <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
            ตั้งเป็นภาคเรียนปัจจุบัน
          </label>
          <div className="flex gap-2">
            <button type="submit" className="px-3 py-2 bg-blue-700 text-white text-sm rounded-lg inline-flex items-center gap-1">
              <Save className="w-4 h-4" /> บันทึก
            </button>
            <button type="button" onClick={() => setEditing(null)} className="px-3 py-2 bg-slate-200 text-slate-700 text-sm rounded-lg">
              <X className="w-4 h-4" />
            </button>
          </div>
        </form>
      )}

      <table className="w-full text-sm">
        <thead className="bg-slate-50 border-b">
          <tr>
            <th className="text-left px-3 py-2">ภาคเรียน / ปีการศึกษา</th>
            <th className="text-left px-3 py-2">สถานะ</th>
            <th className="text-right px-3 py-2">จัดการ</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {filtered.map((s) => (
            <tr key={s.id}>
              <td className="px-3 py-2 font-medium">{s.term}/{s.academicYear}</td>
              <td className="px-3 py-2">
                {s.isActive ? (
                  <span className="px-2 py-0.5 rounded-full text-xs bg-emerald-50 text-emerald-700 font-medium">ใช้งานอยู่</span>
                ) : (
                  <span className="text-xs text-slate-400">ทั่วไป</span>
                )}
              </td>
              <td className="px-3 py-2 text-right space-x-2">
                <button onClick={() => openEdit(s)} className="text-blue-600 hover:text-blue-800"><Pencil className="w-4 h-4 inline" /></button>
                <button onClick={() => window.confirm('ลบภาคเรียนนี้?') && removeDocument(COLLECTIONS.semesters, s.id)} className="text-red-600 hover:text-red-800"><Trash2 className="w-4 h-4 inline" /></button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

/* ---------- 3. Departments ---------- */
const DepartmentsCrud: React.FC<{ items: Department[]; search: string }> = ({ items, search }) => {
  const [editing, setEditing] = useState<Department | null>(null);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');

  const filtered = items.filter(
    (d) => d.code.toLowerCase().includes(search.toLowerCase()) || d.name.toLowerCase().includes(search.toLowerCase())
  );

  const openNew = () => {
    setEditing({ id: generateId('dept'), code: '', name: '' });
    setCode('');
    setName('');
  };

  const openEdit = (d: Department) => {
    setEditing(d);
    setCode(d.code);
    setName(d.name);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    await saveDocument(COLLECTIONS.departments, { id: editing.id, code: code.trim(), name: name.trim() });
    setEditing(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="font-semibold text-slate-800">แผนกวิชา ({filtered.length})</h3>
        <button onClick={openNew} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-700 text-white text-sm rounded-lg">
          <Plus className="w-4 h-4" /> เพิ่มแผนกวิชา
        </button>
      </div>

      {editing && (
        <form onSubmit={handleSave} className="p-4 bg-slate-50 border rounded-xl grid sm:grid-cols-3 gap-3 items-end">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">รหัสแผนกวิชา</label>
            <input required value={code} onChange={(e) => setCode(e.target.value)} placeholder="901" className="w-full px-3 py-2 border rounded-lg text-sm bg-white" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">ชื่อแผนกวิชา</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm bg-white" />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="px-3 py-2 bg-blue-700 text-white text-sm rounded-lg inline-flex items-center gap-1"><Save className="w-4 h-4" /> บันทึก</button>
            <button type="button" onClick={() => setEditing(null)} className="px-3 py-2 bg-slate-200 text-slate-700 text-sm rounded-lg"><X className="w-4 h-4" /></button>
          </div>
        </form>
      )}

      <table className="w-full text-sm">
        <thead className="bg-slate-50 border-b">
          <tr>
            <th className="text-left px-3 py-2">รหัส</th>
            <th className="text-left px-3 py-2">ชื่อแผนกวิชา</th>
            <th className="text-right px-3 py-2">จัดการ</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {filtered.map((d) => (
            <tr key={d.id}>
              <td className="px-3 py-2 font-mono">{d.code}</td>
              <td className="px-3 py-2 font-medium">{d.name}</td>
              <td className="px-3 py-2 text-right space-x-2">
                <button onClick={() => openEdit(d)} className="text-blue-600"><Pencil className="w-4 h-4 inline" /></button>
                <button onClick={() => window.confirm('ลบแผนกวิชานี้?') && removeDocument(COLLECTIONS.departments, d.id)} className="text-red-600"><Trash2 className="w-4 h-4 inline" /></button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

/* ---------- 4. Teachers ---------- */
const TeachersCrud: React.FC<{ items: Teacher[]; departments: Department[]; search: string }> = ({
  items,
  departments,
  search,
}) => {
  const [editing, setEditing] = useState<Teacher | null>(null);
  const [form, setForm] = useState({
    code: '',
    fullName: '',
    education: '',
    position: '',
    departmentId: departments[0]?.id || 'dept_901',
    isDepartmentHead: false,
    teachingLevelType: 'ปวช.' as TeachingLevelType,
    minPeriods: 18,
    maxPeriods: MAX_TEACHER_PERIODS,
  });

  const filtered = items
    .filter(
      (t) =>
        t.code.toLowerCase().includes(search.toLowerCase()) ||
        t.fullName.toLowerCase().includes(search.toLowerCase()) ||
        t.position.toLowerCase().includes(search.toLowerCase())
    )
    .sort((a, b) => a.code.localeCompare(b.code));

  const openNew = () => {
    setEditing({
      id: generateId('t'),
      ...form,
      unavailableSlots: [],
      homeroom: null,
    });
    setForm({
      code: '',
      fullName: '',
      education: '',
      position: '',
      departmentId: departments[0]?.id || 'dept_901',
      isDepartmentHead: false,
      teachingLevelType: 'ปวช.',
      minPeriods: 18,
      maxPeriods: MAX_TEACHER_PERIODS,
    });
  };

  const openEdit = (t: Teacher) => {
    setEditing(t);
    setForm({
      code: t.code,
      fullName: t.fullName,
      education: t.education,
      position: t.position,
      departmentId: t.departmentId,
      isDepartmentHead: t.isDepartmentHead,
      teachingLevelType: t.teachingLevelType,
      minPeriods: t.minPeriods,
      maxPeriods: t.maxPeriods,
    });
  };

  const updateCondition = (isHead: boolean, levelType: TeachingLevelType) => {
    const rec = getRecommendedMinPeriods(isHead, levelType);
    setForm((prev) => ({
      ...prev,
      isDepartmentHead: isHead,
      teachingLevelType: levelType,
      minPeriods: rec.min,
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    await saveDocument(COLLECTIONS.teachers, {
      ...editing,
      ...form,
      minPeriods: Number(form.minPeriods),
      maxPeriods: Number(form.maxPeriods),
    });
    setEditing(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="font-semibold text-slate-800">รายชื่อครูผู้สอน ({filtered.length})</h3>
        <button onClick={openNew} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-700 text-white text-sm rounded-lg">
          <Plus className="w-4 h-4" /> เพิ่มครูผู้สอน
        </button>
      </div>

      {editing && (
        <form onSubmit={handleSave} className="p-4 bg-slate-50 border rounded-xl space-y-3">
          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">รหัสครู</label>
              <input required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="901011" className="w-full px-3 py-2 border rounded-lg text-sm bg-white" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">ชื่อ-สกุล</label>
              <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm bg-white" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">วุฒิการศึกษา</label>
              <input value={form.education} onChange={(e) => setForm({ ...form, education: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm bg-white" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">ตำแหน่งพิเศษ</label>
              <input value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} placeholder="หัวหน้าแผนก/หัวหน้างาน (ถ้ามี)" className="w-full px-3 py-2 border rounded-lg text-sm bg-white" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">ระดับการสอน (เงื่อนไขพิเศษ)</label>
              <select
                value={form.teachingLevelType}
                onChange={(e) => updateCondition(form.isDepartmentHead, e.target.value as TeachingLevelType)}
                className="w-full px-3 py-2 border rounded-lg text-sm bg-white"
              >
                <option value="ปวช.">ปวช.</option>
                <option value="ปวส.">ปวส.</option>
                <option value="2 ระดับ (หลัก ปวช.)">2 ระดับ (หลัก ปวช.)</option>
                <option value="2 ระดับ (หลัก ปวส.)">2 ระดับ (หลัก ปวส.)</option>
              </select>
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-700 pt-5">
              <input
                type="checkbox"
                checked={form.isDepartmentHead}
                onChange={(e) => updateCondition(e.target.checked, form.teachingLevelType)}
              />
              เป็นหัวหน้างาน / หัวหน้าแผนก
            </label>
          </div>
          <div className="grid sm:grid-cols-3 gap-3 items-end">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">คาบขั้นต่ำ/สัปดาห์</label>
              <input type="number" min={0} max={50} value={form.minPeriods} onChange={(e) => setForm({ ...form, minPeriods: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg text-sm bg-white" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">คาบสูงสุด/สัปดาห์</label>
              <input type="number" min={1} max={55} value={form.maxPeriods} onChange={(e) => setForm({ ...form, maxPeriods: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg text-sm bg-white" />
            </div>
            <div className="flex gap-2">
              <button type="submit" className="px-4 py-2 bg-blue-700 text-white text-sm rounded-lg inline-flex items-center gap-1"><Save className="w-4 h-4" /> บันทึก</button>
              <button type="button" onClick={() => setEditing(null)} className="px-3 py-2 bg-slate-200 text-slate-700 text-sm rounded-lg">ยกเลิก</button>
            </div>
          </div>
        </form>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b">
            <tr>
              <th className="text-left px-3 py-2">รหัส</th>
              <th className="text-left px-3 py-2">ชื่อ-สกุล</th>
              <th className="text-left px-3 py-2">วุฒิ / ตำแหน่ง</th>
              <th className="text-left px-3 py-2">เกณฑ์คาบสอน</th>
              <th className="text-right px-3 py-2">จัดการ</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtered.map((t) => (
              <tr key={t.id}>
                <td className="px-3 py-2 font-mono text-xs">{t.code}</td>
                <td className="px-3 py-2 font-medium">{t.fullName}</td>
                <td className="px-3 py-2">
                  <div className="text-slate-700">{t.education}</div>
                  {t.position && <div className="text-xs text-blue-700">{t.position}</div>}
                </td>
                <td className="px-3 py-2 text-xs">
                  {t.minPeriods}–{t.maxPeriods} คาบ ({t.teachingLevelType})
                </td>
                <td className="px-3 py-2 text-right space-x-2">
                  <button onClick={() => openEdit(t)} className="text-blue-600"><Pencil className="w-4 h-4 inline" /></button>
                  <button onClick={() => window.confirm(`ลบครู ${t.fullName}?`) && removeDocument(COLLECTIONS.teachers, t.id)} className="text-red-600"><Trash2 className="w-4 h-4 inline" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* ---------- 5. Subjects ---------- */
const SubjectsCrud: React.FC<{ items: Subject[]; search: string }> = ({ items, search }) => {
  const [editing, setEditing] = useState<Subject | null>(null);
  const [form, setForm] = useState({
    code: '',
    name: '',
    theoryHours: 1,
    practiceHours: 2,
    credits: 2,
    totalPeriods: 3,
    level: 'ปวช.' as EducationLevel,
    requiresLab: true,
  });

  const filtered = items
    .filter(
      (s) =>
        s.code.toLowerCase().includes(search.toLowerCase()) ||
        s.name.toLowerCase().includes(search.toLowerCase())
    )
    .sort((a, b) => a.code.localeCompare(b.code));

  const openNew = () => {
    setEditing({ id: generateId('s'), ...form });
    setForm({ code: '', name: '', theoryHours: 1, practiceHours: 2, credits: 2, totalPeriods: 3, level: 'ปวช.', requiresLab: true });
  };

  const openEdit = (s: Subject) => {
    setEditing(s);
    setForm({
      code: s.code,
      name: s.name,
      theoryHours: s.theoryHours,
      practiceHours: s.practiceHours,
      credits: s.credits,
      totalPeriods: s.totalPeriods,
      level: s.level,
      requiresLab: s.requiresLab,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    await saveDocument(COLLECTIONS.subjects, {
      id: editing.id,
      ...form,
      code: form.code.trim(),
      name: form.name.trim(),
      theoryHours: Number(form.theoryHours),
      practiceHours: Number(form.practiceHours),
      credits: Number(form.credits),
      totalPeriods: Number(form.totalPeriods),
    });
    setEditing(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="font-semibold text-slate-800">รายวิชา ({filtered.length})</h3>
        <button onClick={openNew} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-700 text-white text-sm rounded-lg">
          <Plus className="w-4 h-4" /> เพิ่มรายวิชา
        </button>
      </div>

      {editing && (
        <form onSubmit={handleSave} className="p-4 bg-slate-50 border rounded-xl space-y-3">
          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">รหัสวิชา</label>
              <input required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="31901-2005" className="w-full px-3 py-2 border rounded-lg text-sm bg-white" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1">ชื่อรายวิชา</label>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm bg-white" />
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 items-end">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">ท. (ทฤษฎี)</label>
              <input type="number" min={0} value={form.theoryHours} onChange={(e) => setForm({ ...form, theoryHours: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg text-sm bg-white" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">ป. (ปฏิบัติ)</label>
              <input type="number" min={0} value={form.practiceHours} onChange={(e) => setForm({ ...form, practiceHours: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg text-sm bg-white" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">น. (หน่วยกิต)</label>
              <input type="number" min={0} value={form.credits} onChange={(e) => setForm({ ...form, credits: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg text-sm bg-white" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">ชม.สอนจริง</label>
              <input type="number" min={1} max={10} value={form.totalPeriods} onChange={(e) => setForm({ ...form, totalPeriods: Number(e.target.value) })} className="w-full px-3 py-2 border rounded-lg text-sm bg-white" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">ระดับ</label>
              <select value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value as EducationLevel })} className="w-full px-3 py-2 border rounded-lg text-sm bg-white">
                <option value="ปวช.">ปวช.</option>
                <option value="ปวส.">ปวส.</option>
              </select>
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-700 py-2">
              <input type="checkbox" checked={form.requiresLab} onChange={(e) => setForm({ ...form, requiresLab: e.target.checked })} />
              ใช้ห้อง Lab
            </label>
          </div>
          <div className="flex gap-2">
            <button type="submit" className="px-4 py-2 bg-blue-700 text-white text-sm rounded-lg inline-flex items-center gap-1"><Save className="w-4 h-4" /> บันทึก</button>
            <button type="button" onClick={() => setEditing(null)} className="px-3 py-2 bg-slate-200 text-slate-700 text-sm rounded-lg">ยกเลิก</button>
          </div>
        </form>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b">
            <tr>
              <th className="text-left px-3 py-2">รหัสวิชา</th>
              <th className="text-left px-3 py-2">ชื่อรายวิชา</th>
              <th className="text-center px-3 py-2">ระดับ</th>
              <th className="text-center px-3 py-2">ท-ป-น</th>
              <th className="text-center px-3 py-2">ชม.สอน</th>
              <th className="text-right px-3 py-2">จัดการ</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtered.map((s) => (
              <tr key={s.id}>
                <td className="px-3 py-2 font-mono text-xs">{s.code}</td>
                <td className="px-3 py-2 font-medium">{s.name}</td>
                <td className="px-3 py-2 text-center">
                  <span className={`px-2 py-0.5 rounded text-xs ${s.level === 'ปวช.' ? 'bg-amber-50 text-amber-700' : 'bg-purple-50 text-purple-700'}`}>
                    {s.level}
                  </span>
                </td>
                <td className="px-3 py-2 text-center font-mono text-xs">{s.theoryHours}-{s.practiceHours}-{s.credits}</td>
                <td className="px-3 py-2 text-center font-semibold">{s.totalPeriods}</td>
                <td className="px-3 py-2 text-right space-x-2">
                  <button onClick={() => openEdit(s)} className="text-blue-600"><Pencil className="w-4 h-4 inline" /></button>
                  <button onClick={() => window.confirm(`ลบวิชา ${s.code}?`) && removeDocument(COLLECTIONS.subjects, s.id)} className="text-red-600"><Trash2 className="w-4 h-4 inline" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* ---------- 6. Student Groups ---------- */
const GroupsCrud: React.FC<{ items: StudentGroup[]; departments: Department[]; search: string }> = ({
  items,
  departments,
  search,
}) => {
  const [editing, setEditing] = useState<StudentGroup | null>(null);
  const [form, setForm] = useState({
    code: '',
    name: '',
    shortName: '',
    level: 'ปวช.' as EducationLevel,
    year: 1,
    studentCount: 25,
    departmentId: departments[0]?.id || 'dept_901',
    note: '',
  });

  const filtered = items
    .filter(
      (g) =>
        g.code.includes(search) ||
        g.name.toLowerCase().includes(search.toLowerCase()) ||
        g.shortName.toLowerCase().includes(search.toLowerCase())
    )
    .sort((a, b) => a.code.localeCompare(b.code));

  const openNew = () => {
    setEditing({ id: generateId('g'), ...form });
    setForm({ code: '', name: '', shortName: '', level: 'ปวช.', year: 1, studentCount: 25, departmentId: departments[0]?.id || 'dept_901', note: '' });
  };

  const openEdit = (g: StudentGroup) => {
    setEditing(g);
    setForm({
      code: g.code,
      name: g.name,
      shortName: g.shortName,
      level: g.level,
      year: g.year,
      studentCount: g.studentCount,
      departmentId: g.departmentId,
      note: g.note || '',
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    await saveDocument(COLLECTIONS.studentGroups, {
      id: editing.id,
      ...form,
      year: Number(form.year),
      studentCount: Number(form.studentCount),
    });
    setEditing(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="font-semibold text-slate-800">กลุ่มเรียน ({filtered.length})</h3>
        <button onClick={openNew} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-700 text-white text-sm rounded-lg">
          <Plus className="w-4 h-4" /> เพิ่มกลุ่มเรียน
        </button>
      </div>

      {editing && (
        <form onSubmit={handleSave} className="p-4 bg-slate-50 border rounded-xl space-y-3">
          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">รหัสกลุ่มเรียน</label>
              <input required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="692190101" className="w-full px-3 py-2 border rounded-lg text-sm bg-white" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">ชื่อกลุ่มเรียน</label>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm bg-white" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">ชื่อย่อ</label>
              <input required value={form.shortName} onChange={(e) => setForm({ ...form, shortName: e.target.value })} placeholder="IT.1/1" className="w-full px-3 py-2 border rounded-lg text-sm bg-white" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">ระดับ</label>
              <select value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value as EducationLevel })} className="w-full px-3 py-2 border rounded-lg text-sm bg-white">
                <option value="ปวช.">ปวช.</option>
                <option value="ปวส.">ปวส.</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">ชั้นปี / จำนวน นศ.</label>
              <div className="flex gap-2">
                <input type="number" min={1} max={3} value={form.year} onChange={(e) => setForm({ ...form, year: Number(e.target.value) })} className="w-1/2 px-3 py-2 border rounded-lg text-sm bg-white" />
                <input type="number" min={1} value={form.studentCount} onChange={(e) => setForm({ ...form, studentCount: Number(e.target.value) })} className="w-1/2 px-3 py-2 border rounded-lg text-sm bg-white" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">หมายเหตุ</label>
              <input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="เช่น จบ.ม.6,ต่างสาขา" className="w-full px-3 py-2 border rounded-lg text-sm bg-white" />
            </div>
          </div>
          <div className="flex gap-2">
            <button type="submit" className="px-4 py-2 bg-blue-700 text-white text-sm rounded-lg inline-flex items-center gap-1"><Save className="w-4 h-4" /> บันทึก</button>
            <button type="button" onClick={() => setEditing(null)} className="px-3 py-2 bg-slate-200 text-slate-700 text-sm rounded-lg">ยกเลิก</button>
          </div>
        </form>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b">
            <tr>
              <th className="text-left px-3 py-2">รหัส</th>
              <th className="text-left px-3 py-2">ชื่อย่อ</th>
              <th className="text-left px-3 py-2">ชื่อกลุ่มเรียน</th>
              <th className="text-center px-3 py-2">ระดับ/ชั้นปี</th>
              <th className="text-center px-3 py-2">นศ. (คน)</th>
              <th className="text-right px-3 py-2">จัดการ</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtered.map((g) => (
              <tr key={g.id}>
                <td className="px-3 py-2 font-mono text-xs">{g.code}</td>
                <td className="px-3 py-2 font-semibold text-blue-700">{g.shortName}</td>
                <td className="px-3 py-2">
                  {g.name}
                  {g.note && <span className="ml-2 text-xs text-slate-500">({g.note})</span>}
                </td>
                <td className="px-3 py-2 text-center">{g.level} ปี {g.year}</td>
                <td className="px-3 py-2 text-center">{g.studentCount}</td>
                <td className="px-3 py-2 text-right space-x-2">
                  <button onClick={() => openEdit(g)} className="text-blue-600"><Pencil className="w-4 h-4 inline" /></button>
                  <button onClick={() => window.confirm(`ลบกลุ่ม ${g.shortName}?`) && removeDocument(COLLECTIONS.studentGroups, g.id)} className="text-red-600"><Trash2 className="w-4 h-4 inline" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* ---------- 7. Rooms ---------- */
const RoomsCrud: React.FC<{ items: Room[]; departments: Department[]; search: string }> = ({
  items,
  departments,
  search,
}) => {
  const [editing, setEditing] = useState<Room | null>(null);
  const [form, setForm] = useState({
    code: '',
    name: '',
    type: 'lab' as RoomType,
    capacity: 40,
    departmentId: departments[0]?.id || 'dept_901',
  });

  const filtered = items
    .filter(
      (r) =>
        r.code.toLowerCase().includes(search.toLowerCase()) ||
        r.name.toLowerCase().includes(search.toLowerCase())
    )
    .sort((a, b) => a.code.localeCompare(b.code));

  const openNew = () => {
    setEditing({ id: generateId('r'), ...form });
    setForm({ code: '', name: '', type: 'lab', capacity: 40, departmentId: departments[0]?.id || 'dept_901' });
  };

  const openEdit = (r: Room) => {
    setEditing(r);
    setForm({ code: r.code, name: r.name, type: r.type, capacity: r.capacity, departmentId: r.departmentId });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    await saveDocument(COLLECTIONS.rooms, { id: editing.id, ...form, capacity: Number(form.capacity) });
    setEditing(null);
  };

  const typeLabel: Record<RoomType, string> = {
    lab: 'ห้องปฏิบัติการ (Lab)',
    lecture: 'ห้องบรรยาย',
    activity: 'ลานกิจกรรม',
    workplace: 'สถานประกอบการ',
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="font-semibold text-slate-800">ห้องเรียน ({filtered.length})</h3>
        <button onClick={openNew} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-700 text-white text-sm rounded-lg">
          <Plus className="w-4 h-4" /> เพิ่มห้องเรียน
        </button>
      </div>

      {editing && (
        <form onSubmit={handleSave} className="p-4 bg-slate-50 border rounded-xl grid sm:grid-cols-5 gap-3 items-end">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">รหัสห้อง</label>
            <input required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="IT4" className="w-full px-3 py-2 border rounded-lg text-sm bg-white" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">ชื่อห้องเรียน</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm bg-white" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">ประเภท / ความจุ</label>
            <div className="flex gap-2">
              <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as RoomType })} className="w-2/3 px-2 py-2 border rounded-lg text-xs bg-white">
                <option value="lab">Lab</option>
                <option value="lecture">บรรยาย</option>
                <option value="activity">กิจกรรม</option>
                <option value="workplace">สถานประกอบการ</option>
              </select>
              <input type="number" min={1} value={form.capacity} onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })} className="w-1/3 px-2 py-2 border rounded-lg text-sm bg-white" />
            </div>
          </div>
          <div className="flex gap-2">
            <button type="submit" className="px-3 py-2 bg-blue-700 text-white text-sm rounded-lg inline-flex items-center gap-1"><Save className="w-4 h-4" /> บันทึก</button>
            <button type="button" onClick={() => setEditing(null)} className="px-3 py-2 bg-slate-200 text-slate-700 text-sm rounded-lg"><X className="w-4 h-4" /></button>
          </div>
        </form>
      )}

      <table className="w-full text-sm">
        <thead className="bg-slate-50 border-b">
          <tr>
            <th className="text-left px-3 py-2">รหัสห้อง</th>
            <th className="text-left px-3 py-2">ชื่อห้อง</th>
            <th className="text-left px-3 py-2">ประเภท</th>
            <th className="text-center px-3 py-2">ความจุ</th>
            <th className="text-right px-3 py-2">จัดการ</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {filtered.map((r) => (
            <tr key={r.id}>
              <td className="px-3 py-2 font-mono font-semibold">{r.code}</td>
              <td className="px-3 py-2">{r.name}</td>
              <td className="px-3 py-2 text-xs text-slate-600">{typeLabel[r.type]}</td>
              <td className="px-3 py-2 text-center">{r.capacity}</td>
              <td className="px-3 py-2 text-right space-x-2">
                <button onClick={() => openEdit(r)} className="text-blue-600"><Pencil className="w-4 h-4 inline" /></button>
                <button onClick={() => window.confirm(`ลบห้อง ${r.code}?`) && removeDocument(COLLECTIONS.rooms, r.id)} className="text-red-600"><Trash2 className="w-4 h-4 inline" /></button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
