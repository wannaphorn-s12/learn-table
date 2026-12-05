import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  writeBatch,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import {
  Institution,
  Semester,
  Department,
  Teacher,
  StudentGroup,
  Subject,
  Room,
  TeachingAssignment,
  TimetableDoc,
} from '../types';
import { buildSeedData } from '../data/seedData';

export const COLLECTIONS = {
  institution: 'institution',
  semesters: 'semesters',
  departments: 'departments',
  teachers: 'teachers',
  studentGroups: 'studentGroups',
  subjects: 'subjects',
  rooms: 'rooms',
  teachingAssignments: 'teachingAssignments',
  timetables: 'timetables',
} as const;

function stripUndefined<T>(obj: T): T {
  if (obj === null || obj === undefined) return obj;
  if (Array.isArray(obj)) {
    return obj.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (typeof obj === 'object') {
    const clean: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
      if (v !== undefined) {
        clean[k] = stripUndefined(v);
      }
    }
    return clean as T;
  }
  return obj;
}

export function subscribeCollection<T extends { id: string }>(
  colName: string,
  onData: (items: T[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, colName),
    (snap) => {
      const list = snap.docs.map((d) => ({ ...d.data(), id: d.id }) as T);
      onData(list);
    },
    (err) => {
      console.error(`Firestore error on ${colName}:`, err);
      onError?.(err);
    }
  );
}

export async function saveDocument<T extends { id: string }>(
  colName: string,
  item: T
): Promise<void> {
  const ref = doc(db, colName, item.id);
  await setDoc(ref, stripUndefined(item), { merge: true });
}

export async function removeDocument(colName: string, id: string): Promise<void> {
  await deleteDoc(doc(db, colName, id));
}

export async function saveInstitution(inst: Institution): Promise<void> {
  await saveDocument(COLLECTIONS.institution, inst);
}

export async function saveTimetable(timetable: TimetableDoc): Promise<void> {
  await saveDocument(COLLECTIONS.timetables, timetable);
}

export function generateId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * นำเข้าข้อมูลตั้งต้นทั้งหมดจากไฟล์ Excel วิทยาลัยเทคนิคระยอง ลง Firestore
 */
export async function seedInitialData(): Promise<void> {
  const data = buildSeedData();
  const operations: Array<{ col: string; item: { id: string } }> = [
    { col: COLLECTIONS.institution, item: data.institution },
    ...data.semesters.map((item) => ({ col: COLLECTIONS.semesters, item })),
    ...data.departments.map((item) => ({ col: COLLECTIONS.departments, item })),
    ...data.teachers.map((item) => ({ col: COLLECTIONS.teachers, item })),
    ...data.studentGroups.map((item) => ({ col: COLLECTIONS.studentGroups, item })),
    ...data.subjects.map((item) => ({ col: COLLECTIONS.subjects, item })),
    ...data.rooms.map((item) => ({ col: COLLECTIONS.rooms, item })),
    ...data.assignments.map((item) => ({ col: COLLECTIONS.teachingAssignments, item })),
  ];

  // Firestore batch limit is 500 writes
  const chunkSize = 400;
  for (let i = 0; i < operations.length; i += chunkSize) {
    const batch = writeBatch(db);
    const chunk = operations.slice(i, i + chunkSize);
    for (const op of chunk) {
      const ref = doc(db, op.col, op.item.id);
      batch.set(ref, stripUndefined(op.item));
    }
    await batch.commit();
  }
}

export type AppDataBundle = {
  institution: Institution | null;
  semesters: Semester[];
  departments: Department[];
  teachers: Teacher[];
  studentGroups: StudentGroup[];
  subjects: Subject[];
  rooms: Room[];
  assignments: TeachingAssignment[];
  timetables: TimetableDoc[];
};
