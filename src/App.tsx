import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Database,
  ClipboardList,
  Sliders,
  CalendarDays,
  LogOut,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from './contexts/AuthContext';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { MasterDataPage } from './pages/MasterDataPage';
import { AssignmentsPage } from './pages/AssignmentsPage';
import { ConstraintsPage } from './pages/ConstraintsPage';
import { TimetablePage } from './pages/TimetablePage';
import { AppDataBundle, COLLECTIONS, subscribeCollection } from './services/firestoreService';
import {
  Department,
  Institution,
  Room,
  Semester,
  StudentGroup,
  Subject,
  Teacher,
  TeachingAssignment,
  TimetableDoc,
} from './types';

type NavTab = 'dashboard' | 'master' | 'assignments' | 'constraints' | 'timetable';

export function App() {
  const { user, username, loading, logout } = useAuth();
  const [tab, setTab] = useState<NavTab>('dashboard');
  const [dbError, setDbError] = useState('');

  const [institution, setInstitution] = useState<Institution | null>(null);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [studentGroups, setStudentGroups] = useState<StudentGroup[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [assignments, setAssignments] = useState<TeachingAssignment[]>([]);
  const [timetables, setTimetables] = useState<TimetableDoc[]>([]);
  const [selectedSemesterId, setSelectedSemesterId] = useState<string>('');

  useEffect(() => {
    if (!user) return;
    setDbError('');
    const onErr = (err: Error) => {
      setDbError(
        `ไม่สามารถเชื่อมต่อ Cloud Firestore ได้ (${err.message}) — กรุณาตรวจสอบว่าได้เปิดใช้งาน Firestore และตั้งค่า Security Rules แล้ว`
      );
    };

    const unsubs = [
      subscribeCollection<Institution>(
        COLLECTIONS.institution,
        (list) => setInstitution(list[0] || null),
        onErr
      ),
      subscribeCollection<Semester>(COLLECTIONS.semesters, setSemesters, onErr),
      subscribeCollection<Department>(COLLECTIONS.departments, setDepartments, onErr),
      subscribeCollection<Teacher>(COLLECTIONS.teachers, setTeachers, onErr),
      subscribeCollection<StudentGroup>(COLLECTIONS.studentGroups, setStudentGroups, onErr),
      subscribeCollection<Subject>(COLLECTIONS.subjects, setSubjects, onErr),
      subscribeCollection<Room>(COLLECTIONS.rooms, setRooms, onErr),
      subscribeCollection<TeachingAssignment>(
        COLLECTIONS.teachingAssignments,
        setAssignments,
        onErr
      ),
      subscribeCollection<TimetableDoc>(COLLECTIONS.timetables, setTimetables, onErr),
    ];

    return () => unsubs.forEach((u) => u());
  }, [user]);

  useEffect(() => {
    if (semesters.length > 0 && !semesters.some((s) => s.id === selectedSemesterId)) {
      const active = semesters.find((s) => s.isActive) || semesters[0];
      setSelectedSemesterId(active.id);
    }
  }, [semesters, selectedSemesterId]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600">
        กำลังตรวจสอบสิทธิ์การใช้งาน...
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  const data: AppDataBundle = {
    institution,
    semesters,
    departments,
    teachers,
    studentGroups,
    subjects,
    rooms,
    assignments,
    timetables,
  };

  const activeSemesterId = selectedSemesterId || semesters[0]?.id || 'sem_2_2569';

  const navItems: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] =
    [
      { id: 'dashboard', label: 'ภาพรวม', icon: LayoutDashboard },
      { id: 'master', label: 'ข้อมูลพื้นฐาน (CRUD)', icon: Database },
      { id: 'assignments', label: 'มอบหมายวิชาสอน', icon: ClipboardList },
      { id: 'constraints', label: 'เงื่อนไขรอง', icon: Sliders },
      { id: 'timetable', label: 'จัดตารางสอน', icon: CalendarDays },
    ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Top Navbar */}
      <header className="no-print sticky top-0 z-30 bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-700 text-white flex items-center justify-center">
              <CalendarDays className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-slate-900 leading-tight">Learn-Table</div>
              <div className="text-[11px] text-slate-500">
                {institution?.name || 'ระบบจัดตารางสอน'}
              </div>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition ${
                  tab === item.id
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <item.icon className="w-4 h-4" />
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {semesters.length > 0 && (
              <select
                value={activeSemesterId}
                onChange={(e) => setSelectedSemesterId(e.target.value)}
                className="px-2.5 py-1.5 text-xs font-medium border border-slate-300 rounded-lg bg-slate-50"
              >
                {semesters.map((s) => (
                  <option key={s.id} value={s.id}>
                    ภาคเรียน {s.term}/{s.academicYear}
                  </option>
                ))}
              </select>
            )}
            <span className="hidden lg:inline text-xs text-slate-500 max-w-[140px] truncate">
              {username}
            </span>
            <button
              onClick={() => logout()}
              title="ออกจากระบบ"
              className="p-2 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600 transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mobile nav */}
        <div className="md:hidden flex overflow-x-auto gap-1 px-3 pb-2">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${
                tab === item.id ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-600'
              }`}
            >
              <item.icon className="w-3.5 h-3.5" />
              {item.label}
            </button>
          ))}
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
        {dbError && (
          <div className="no-print mb-4 flex items-start gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{dbError}</span>
          </div>
        )}

        {tab === 'dashboard' && (
          <DashboardPage
            data={data}
            activeSemesterId={activeSemesterId}
            onNavigate={(next) => setTab(next as NavTab)}
          />
        )}
        {tab === 'master' && <MasterDataPage data={data} />}
        {tab === 'assignments' && (
          <AssignmentsPage data={data} activeSemesterId={activeSemesterId} />
        )}
        {tab === 'constraints' && <ConstraintsPage data={data} />}
        {tab === 'timetable' && (
          <TimetablePage data={data} activeSemesterId={activeSemesterId} />
        )}
      </main>
    </div>
  );
}

export default App;
