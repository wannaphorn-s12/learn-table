import {
  Institution,
  Semester,
  Department,
  Teacher,
  StudentGroup,
  Subject,
  Room,
  TeachingAssignment,
} from '../types';
import { getRecommendedMinPeriods, MAX_TEACHER_PERIODS } from '../constants/schedule';

export function buildSeedData() {
  const institution: Institution = {
    id: 'default',
    name: 'วิทยาลัยเทคนิคระยอง',
    logoUrl: '',
    signatories: [
      { role: 'หัวหน้าแผนกวิชา', name: 'นางสาวทัศนีย์ โชติภักดี' },
      { role: 'หัวหน้างานพัฒนาหลักสูตรฯ', name: 'นางสาวญาธิดา แสงรัตน์' },
      { role: 'รองผู้อำนวยการฝ่ายวิชาการ', name: 'นางรักชนก โคตรพันธ์' },
      { role: 'ผู้อำนวยการ', name: 'นายกิตติพงค์ อุตตมะเวทิน' },
    ],
  };

  const semesters: Semester[] = [
    { id: 'sem_1_2569', term: 1, academicYear: '2569', isActive: false },
    { id: 'sem_2_2569', term: 2, academicYear: '2569', isActive: true },
  ];

  const departments: Department[] = [
    { id: 'dept_901', code: '901', name: 'เทคโนโลยีสารสนเทศและการสื่อสาร' },
  ];

  const mkTeacher = (
    id: string,
    code: string,
    fullName: string,
    education: string,
    position: string,
    isDepartmentHead: boolean,
    teachingLevelType: Teacher['teachingLevelType']
  ): Teacher => {
    const rec = getRecommendedMinPeriods(isDepartmentHead, teachingLevelType);
    return {
      id,
      code,
      fullName,
      education,
      position,
      departmentId: 'dept_901',
      isDepartmentHead,
      teachingLevelType,
      minPeriods: rec.min,
      maxPeriods: MAX_TEACHER_PERIODS,
      unavailableSlots: [],
      homeroom: null,
    };
  };

  const teachers: Teacher[] = [
    mkTeacher('t_1', '901001', 'นางสาวทัศนีย์ โชติภักดี', 'ศึกษาศาสตรบัณฑิต', 'หัวหน้าแผนกวิชาเทคโนโลยีสารสนเทศ', true, 'ปวช.'),
    mkTeacher('t_2', '901002', 'นายปริญญา จำเนียรพล', 'วิทยาศาสตรมหาบัณฑิต', 'หัวหน้างานศูนย์ดิจิทัลและสื่อสารองค์กร', true, 'ปวส.'),
    mkTeacher('t_3', '901003', 'นายคมสรรค์ ภูทอง', 'ครุศาสตรอุตสาหกรรมดุษฎีบัณฑิต', '', false, 'ปวส.'),
    mkTeacher('t_4', '901004', 'นางสาวปิติณัช พุกอ่อน', 'วิทยาศาสตรมหาบัณฑิต', 'หัวหน้างานส่งเสริมธุรกิจและการเป็นผู้ประกอบการ', true, 'ปวช.'),
    mkTeacher('t_5', '901005', 'นายสันติชัย มีชอบ', 'วิทยาศาสตรบัณฑิต', '', false, 'ปวส.'),
    mkTeacher('t_6', '901006', 'นายจักรกฤษณ์ ทับทิมทอง', 'วิทยาศาสตรบัณฑิต', '', false, 'ปวช.'),
    mkTeacher('t_7', '901007', 'นายภูบดี แผ่ตระกูล', 'Bachelor of Education', '', false, 'ปวช.'),
    mkTeacher('t_8', '901008', 'นางสาวสุภัค พุ่มจำปา', 'ครุศาสตรอุตสาหกรรมบัณฑิต', '', false, 'ปวช.'),
    mkTeacher('t_9', '901009', 'นายชนาวีร์ พรเอนก', 'ครุศาสตรอุตสาหกรรมบัณฑิต', '', false, 'ปวช.'),
    mkTeacher('t_10', '901010', 'นางสาวศิริอาภา ทองเพ็ง', 'ครุศาสตรอุตสาหกรรมบัณฑิต', '', false, 'ปวช.'),
  ];

  const studentGroups: StudentGroup[] = [
    { id: 'g_692190101', code: '692190101', name: 'เทคโนโลยีสารสนเทศ 1/1', shortName: 'IT.1/1', level: 'ปวช.', year: 1, studentCount: 25, departmentId: 'dept_901' },
    { id: 'g_692190102', code: '692190102', name: 'เทคโนโลยีสารสนเทศ 1/2', shortName: 'IT.1/2', level: 'ปวช.', year: 1, studentCount: 25, departmentId: 'dept_901' },
    { id: 'g_682190101', code: '682190101', name: 'เทคโนโลยีสารสนเทศและการสื่อสาร 2/1', shortName: 'IT.2/1', level: 'ปวช.', year: 2, studentCount: 24, departmentId: 'dept_901' },
    { id: 'g_682190102', code: '682190102', name: 'เทคโนโลยีสารสนเทศและการสื่อสาร 2/2', shortName: 'IT.2/2', level: 'ปวช.', year: 2, studentCount: 24, departmentId: 'dept_901' },
    { id: 'g_682190103', code: '682190103', name: 'เทคโนโลยีสารสนเทศและการสื่อสาร 2/3', shortName: 'IT.2/3', level: 'ปวช.', year: 2, studentCount: 22, departmentId: 'dept_901' },
    { id: 'g_672190101', code: '672190101', name: 'เทคโนโลยีสารสนเทศ 3/1', shortName: 'IT.3/1', level: 'ปวช.', year: 3, studentCount: 23, departmentId: 'dept_901' },
    { id: 'g_672190102', code: '672190102', name: 'เทคโนโลยีสารสนเทศ 3/2', shortName: 'IT.3/2', level: 'ปวช.', year: 3, studentCount: 22, departmentId: 'dept_901' },
    { id: 'g_672190103', code: '672190103', name: 'เทคโนโลยีสารสนเทศ 3/3', shortName: 'IT.3/3', level: 'ปวช.', year: 3, studentCount: 20, departmentId: 'dept_901' },
    { id: 'g_693190101', code: '693190101', name: 'เทคโนโลยีสารสนเทศ 1/1', shortName: 'สIT.1/1', level: 'ปวส.', year: 1, studentCount: 17, departmentId: 'dept_901' },
    { id: 'g_693190102', code: '693190102', name: 'เทคโนโลยีสารสนเทศ 1/2', shortName: 'สIT.1/2', level: 'ปวส.', year: 1, studentCount: 29, departmentId: 'dept_901', note: 'จบ.ม.6,ต่างสาขา' },
    { id: 'g_683190101', code: '683190101', name: 'เทคโนโลยีสารสนเทศ 2/1', shortName: 'สIT.2/1', level: 'ปวส.', year: 2, studentCount: 25, departmentId: 'dept_901' },
    { id: 'g_683190102', code: '683190102', name: 'เทคโนโลยีสารสนเทศ 2/2', shortName: 'สIT.2/2', level: 'ปวส.', year: 2, studentCount: 36, departmentId: 'dept_901', note: 'ม.6,ต่างสาขา' },
  ];

  const rooms: Room[] = [
    { id: 'r_it1', code: 'IT1', name: 'ห้องปฏิบัติการคอมพิวเตอร์ IT1', type: 'lab', capacity: 40, departmentId: 'dept_901' },
    { id: 'r_it2', code: 'IT2', name: 'ห้องปฏิบัติการคอมพิวเตอร์ IT2', type: 'lab', capacity: 40, departmentId: 'dept_901' },
    { id: 'r_it3', code: 'IT3', name: 'ห้องปฏิบัติการเครือข่าย IT3', type: 'lab', capacity: 40, departmentId: 'dept_901' },
    { id: 'r_it4', code: 'IT4', name: 'ห้องปฏิบัติการคอมพิวเตอร์ IT4', type: 'lab', capacity: 40, departmentId: 'dept_901' },
    { id: 'r_it5', code: 'IT5', name: 'ห้องปฏิบัติการคอมพิวเตอร์ IT5', type: 'lab', capacity: 40, departmentId: 'dept_901' },
    { id: 'r_it6', code: 'IT6', name: 'ห้องปฏิบัติการมัลติมีเดีย IT6', type: 'lab', capacity: 40, departmentId: 'dept_901' },
    { id: 'r_lec1', code: 'IT-L1', name: 'ห้องเรียนทฤษฎี 1', type: 'lecture', capacity: 60, departmentId: 'dept_901' },
    { id: 'r_lec2', code: 'IT-L2', name: 'ห้องเรียนทฤษฎี 2', type: 'lecture', capacity: 60, departmentId: 'dept_901' },
    { id: 'r_act', code: 'กิจกรรม', name: 'ลานกิจกรรม/หอประชุม', type: 'activity', capacity: 200, departmentId: 'dept_901' },
    { id: 'r_work', code: 'สถานประกอบการ', name: 'สถานประกอบการ (ทวิภาคี)', type: 'workplace', capacity: 100, departmentId: 'dept_901' },
  ];

  const subjects: Subject[] = [
    // ปวช. 1
    { id: 's_20001_1004', code: '20001-1004', name: 'กฎหมายแรงงาน', theoryHours: 1, practiceHours: 0, credits: 1, totalPeriods: 1, level: 'ปวช.', requiresLab: false },
    { id: 's_21900_1001', code: '21900-1001', name: 'การเขียนโปรแกรมคอมพิวเตอร์', theoryHours: 1, practiceHours: 2, credits: 2, totalPeriods: 3, level: 'ปวช.', requiresLab: true },
    { id: 's_21900_1004', code: '21900-1004', name: 'หลักการวิเคราะห์และออกแบบระบบเชิงวัตถุ', theoryHours: 1, practiceHours: 2, credits: 2, totalPeriods: 3, level: 'ปวช.', requiresLab: true },
    { id: 's_21901_2008', code: '21901-2008', name: 'การออกแบบส่วนติดต่อผู้ใช้', theoryHours: 1, practiceHours: 2, credits: 2, totalPeriods: 3, level: 'ปวช.', requiresLab: true },
    { id: 's_21901_2001', code: '21901-2001', name: 'ภาษาสอบถามข้อมูลเชิงโครงสร้างเบื้องต้น', theoryHours: 1, practiceHours: 2, credits: 2, totalPeriods: 3, level: 'ปวช.', requiresLab: true },
    { id: 's_21901_2004', code: '21901-2004', name: 'การซ่อมและบำรุงรักษาคอมพิวเตอร์', theoryHours: 1, practiceHours: 3, credits: 2, totalPeriods: 4, level: 'ปวช.', requiresLab: true },
    { id: 's_21901_2010', code: '21901-2010', name: 'การสร้างภาพเคลื่อนไหวเบื้องต้น', theoryHours: 1, practiceHours: 4, credits: 3, totalPeriods: 5, level: 'ปวช.', requiresLab: true },
    { id: 's_21910_2005', code: '21910-2005', name: 'โปรแกรมตารางคำนวณ', theoryHours: 1, practiceHours: 2, credits: 2, totalPeriods: 3, level: 'ปวช.', requiresLab: true },
    // ปวช. 2
    { id: 's_20001_1001', code: '20001-1001', name: 'สุขภาพความปลอดภัยและสิ่งแวดล้อม', theoryHours: 1, practiceHours: 2, credits: 2, totalPeriods: 3, level: 'ปวช.', requiresLab: false },
    { id: 's_20001_1002', code: '20001-1002', name: 'การพัฒนาอย่างยั่งยืน', theoryHours: 1, practiceHours: 2, credits: 2, totalPeriods: 3, level: 'ปวช.', requiresLab: false },
    { id: 's_20001_1003', code: '20001-1003', name: 'ธุรกิจเบื้องต้น', theoryHours: 1, practiceHours: 2, credits: 2, totalPeriods: 3, level: 'ปวช.', requiresLab: false },
    { id: 's_21901_2007', code: '21901-2007', name: 'เทคโนโลยีระบบสมองกลฝังตัวและไอโอที', theoryHours: 1, practiceHours: 2, credits: 2, totalPeriods: 3, level: 'ปวช.', requiresLab: true },
    { id: 's_21901_2015', code: '21901-2015', name: 'การติดตั้งระบบเครือข่ายคอมพิวเตอร์เบื้องต้น', theoryHours: 1, practiceHours: 3, credits: 2, totalPeriods: 4, level: 'ปวช.', requiresLab: true },
    { id: 's_21901_2017', code: '21901-2017', name: 'เทคโนโลยีการนำเข้าข้อมูลเข้าสู่ระบบคอมพิวเตอร์', theoryHours: 1, practiceHours: 2, credits: 2, totalPeriods: 3, level: 'ปวช.', requiresLab: true },
    { id: 's_21910_2021', code: '21910-2021', name: 'สื่อโมชันกราฟิก', theoryHours: 2, practiceHours: 2, credits: 3, totalPeriods: 4, level: 'ปวช.', requiresLab: true },
    // ปวช. 3
    { id: 's_21901_2019', code: '21901-2019', name: 'ปฏิบัติงานซ่อมและบำรุงรักษาคอมพิวเตอร์', theoryHours: 0, practiceHours: 6, credits: 2, totalPeriods: 2, level: 'ปวช.', requiresLab: true },
    { id: 's_21901_2020', code: '21901-2020', name: 'ปฏิบัติงานบริการคอมพิวเตอร์และเทคโนโลยีสารสนเทศ', theoryHours: 0, practiceHours: 6, credits: 2, totalPeriods: 2, level: 'ปวช.', requiresLab: true },
    { id: 's_21901_2009', code: '21901-2009', name: 'การสร้างเกมคอมพิวเตอร์', theoryHours: 1, practiceHours: 4, credits: 3, totalPeriods: 5, level: 'ปวช.', requiresLab: true },
    { id: 's_21901_2011', code: '21901-2011', name: 'การพัฒนาแอปพลิเคชันบนอุปกรณ์เคลื่อนที่', theoryHours: 1, practiceHours: 4, credits: 3, totalPeriods: 5, level: 'ปวช.', requiresLab: true },
    { id: 's_21901_2012', code: '21901-2012', name: 'การพัฒนาระบบร่วมกันด้วยแพลตฟอร์ม', theoryHours: 1, practiceHours: 2, credits: 2, totalPeriods: 3, level: 'ปวช.', requiresLab: true },
    { id: 's_21901_2021', code: '21901-2021', name: 'โครงงานด้านเทคโนโลยีสารสนเทศ', theoryHours: 0, practiceHours: 12, credits: 4, totalPeriods: 4, level: 'ปวช.', requiresLab: true },
    // ปวส. 1
    { id: 's_31901_2002', code: '31901-2002', name: 'ระบบปฏิบัติการเครื่องแม่ข่าย', theoryHours: 1, practiceHours: 4, credits: 3, totalPeriods: 5, level: 'ปวส.', requiresLab: true },
    { id: 's_31901_2005', code: '31901-2005', name: 'การพัฒนาซอฟต์แวร์ด้วยเทคโนโลยี Back-End', theoryHours: 1, practiceHours: 4, credits: 3, totalPeriods: 5, level: 'ปวส.', requiresLab: true },
    { id: 's_31901_2006', code: '31901-2006', name: 'การพัฒนาซอฟต์แวร์เชิงวัตถุ', theoryHours: 1, practiceHours: 4, credits: 3, totalPeriods: 5, level: 'ปวส.', requiresLab: true },
    { id: 's_31901_2011', code: '31901-2011', name: 'การจัดการระบบเครือข่าย', theoryHours: 1, practiceHours: 4, credits: 3, totalPeriods: 5, level: 'ปวส.', requiresLab: true },
    { id: 's_31901_2013', code: '31901-2013', name: 'การพัฒนาไฮบริดแอพพลิเคชั่น', theoryHours: 1, practiceHours: 4, credits: 3, totalPeriods: 5, level: 'ปวส.', requiresLab: true },
    { id: 's_31901_2008', code: '31901-2008', name: 'การพัฒนาซอฟต์แวร์รูปแบบเดฟออฟส์ (DevOps)', theoryHours: 1, practiceHours: 4, credits: 3, totalPeriods: 5, level: 'ปวส.', requiresLab: true },
    { id: 's_31906_2014', code: '31906-2014', name: 'การสร้างสรรค์งานศิลปะด้วยเจเนอเรทีฟเอไอ', theoryHours: 1, practiceHours: 4, credits: 3, totalPeriods: 5, level: 'ปวส.', requiresLab: true },
    { id: 's_31900_0003', code: '31900-0003', name: 'ระบบฐานข้อมูลและการประยุกต์', theoryHours: 1, practiceHours: 4, credits: 3, totalPeriods: 5, level: 'ปวส.', requiresLab: true },
    { id: 's_31900_0004', code: '31900-0004', name: 'ระบบเครือข่ายคอมพิวเตอร์', theoryHours: 1, practiceHours: 4, credits: 3, totalPeriods: 5, level: 'ปวส.', requiresLab: true },
    // ปวส. 2
    { id: 's_31900_1003', code: '31900-1003', name: 'การสร้างสื่อดิจิทัล', theoryHours: 1, practiceHours: 4, credits: 3, totalPeriods: 2, level: 'ปวส.', requiresLab: false },
    { id: 's_31901_2003', code: '31901-2003', name: 'การวิเคราะห์และออกแบบระบบเชิงวัตถุ', theoryHours: 1, practiceHours: 4, credits: 3, totalPeriods: 2, level: 'ปวส.', requiresLab: false },
    { id: 's_31901_2012', code: '31901-2012', name: 'การวิเคราะห์และนำเสนอข้อมูล', theoryHours: 1, practiceHours: 4, credits: 3, totalPeriods: 2, level: 'ปวส.', requiresLab: false },
    { id: 's_31901_2017', code: '31901-2017', name: 'โครงงานด้านเทคโนโลยีสารสนเทศ 2', theoryHours: 0, practiceHours: 6, credits: 2, totalPeriods: 2, level: 'ปวส.', requiresLab: false },
  ];

  let aIdx = 1;
  const mkAssign = (
    subjectId: string,
    teacherId: string,
    groupIds: string[],
    periodsPerWeek: number,
    preferredRoomId?: string
  ): TeachingAssignment => ({
    id: `asg_${aIdx++}`,
    semesterId: 'sem_2_2569',
    subjectId,
    teacherId,
    groupIds,
    periodsPerWeek,
    preferredRoomId,
  });

  const assignments: TeachingAssignment[] = [
    // ปวช. 1 (1/1, 1/2 เรียนรวม)
    mkAssign('s_20001_1004', 't_1', ['g_692190101', 'g_692190102'], 1, 'r_lec1'),
    mkAssign('s_21900_1001', 't_6', ['g_692190101', 'g_692190102'], 3, 'r_it1'),
    mkAssign('s_21900_1004', 't_8', ['g_692190101', 'g_692190102'], 3, 'r_it2'),
    mkAssign('s_21901_2008', 't_8', ['g_692190101', 'g_692190102'], 3, 'r_it2'),
    mkAssign('s_21901_2001', 't_4', ['g_692190101', 'g_692190102'], 3, 'r_it3'),
    mkAssign('s_21901_2004', 't_6', ['g_692190101', 'g_692190102'], 4, 'r_it1'),
    mkAssign('s_21901_2010', 't_7', ['g_692190101', 'g_692190102'], 5, 'r_it6'),
    mkAssign('s_21910_2005', 't_4', ['g_692190101', 'g_692190102'], 3, 'r_it3'),

    // ปวช. 2 (2/1, 2/2 เรียนรวม)
    mkAssign('s_20001_1001', 't_6', ['g_682190101', 'g_682190102'], 3, 'r_lec1'),
    mkAssign('s_20001_1002', 't_1', ['g_682190101', 'g_682190102'], 3, 'r_lec2'),
    mkAssign('s_20001_1003', 't_4', ['g_682190101', 'g_682190102'], 3, 'r_lec1'),
    mkAssign('s_21901_2001', 't_4', ['g_682190101', 'g_682190102'], 3, 'r_it3'),
    mkAssign('s_21901_2007', 't_9', ['g_682190101', 'g_682190102'], 3, 'r_it1'),
    mkAssign('s_21901_2015', 't_6', ['g_682190101', 'g_682190102'], 4, 'r_it3'),
    mkAssign('s_21901_2017', 't_1', ['g_682190101', 'g_682190102'], 3, 'r_it2'),
    mkAssign('s_21910_2021', 't_1', ['g_682190101', 'g_682190102'], 4, 'r_it6'),

    // ปวช. 3 (3/1, 3/2 เรียนรวม)
    mkAssign('s_21901_2019', 't_1', ['g_672190101', 'g_672190102'], 2, 'r_it1'),
    mkAssign('s_21901_2020', 't_7', ['g_672190101', 'g_672190102'], 2, 'r_it1'),
    mkAssign('s_20001_1004', 't_1', ['g_672190101', 'g_672190102'], 1, 'r_lec2'),
    mkAssign('s_21901_2009', 't_8', ['g_672190101', 'g_672190102'], 5, 'r_it6'),
    mkAssign('s_21901_2011', 't_9', ['g_672190101', 'g_672190102'], 5, 'r_it2'),
    mkAssign('s_21901_2012', 't_9', ['g_672190101', 'g_672190102'], 3, 'r_it2'),
    mkAssign('s_21901_2021', 't_1', ['g_672190101', 'g_672190102'], 4, 'r_it1'),

    // ปวส. 1 (1/1, 1/2 เรียนแยก)
    mkAssign('s_31901_2002', 't_5', ['g_693190101'], 5, 'r_it3'),
    mkAssign('s_31901_2002', 't_5', ['g_693190102'], 5, 'r_it3'),
    mkAssign('s_31901_2005', 't_2', ['g_693190101'], 5, 'r_it4'),
    mkAssign('s_31901_2005', 't_2', ['g_693190102'], 5, 'r_it5'),
    mkAssign('s_31901_2006', 't_3', ['g_693190101'], 5, 'r_it4'),
    mkAssign('s_31901_2006', 't_3', ['g_693190102'], 5, 'r_it5'),
    mkAssign('s_31901_2011', 't_3', ['g_693190101'], 5, 'r_it3'),
    mkAssign('s_31901_2011', 't_3', ['g_693190102'], 5, 'r_it3'),
    mkAssign('s_31901_2013', 't_5', ['g_693190101'], 5, 'r_it4'),
    mkAssign('s_31901_2013', 't_5', ['g_693190102'], 5, 'r_it5'),
    mkAssign('s_31901_2008', 't_2', ['g_693190101'], 5, 'r_it4'),
    mkAssign('s_31901_2008', 't_2', ['g_693190102'], 5, 'r_it5'),
    mkAssign('s_31906_2014', 't_2', ['g_693190101'], 5, 'r_it4'),
    mkAssign('s_31906_2014', 't_2', ['g_693190102'], 5, 'r_it5'),
    // ปรับพื้นฐาน (เฉพาะ สIT.1/2 ม.6/ต่างสาขา)
    mkAssign('s_31900_0003', 't_3', ['g_693190102'], 5, 'r_it5'),
    mkAssign('s_31900_0004', 't_5', ['g_693190102'], 5, 'r_it3'),

    // ปวส. 2 (2/1, 2/2 เรียนแยก — สถานประกอบการ/ทวิภาคี)
    mkAssign('s_31900_1003', 't_5', ['g_683190101'], 2, 'r_work'),
    mkAssign('s_31900_1003', 't_5', ['g_683190102'], 2, 'r_work'),
    mkAssign('s_31901_2003', 't_3', ['g_683190101'], 2, 'r_work'),
    mkAssign('s_31901_2003', 't_3', ['g_683190102'], 2, 'r_work'),
    mkAssign('s_31901_2008', 't_2', ['g_683190101'], 2, 'r_work'),
    mkAssign('s_31901_2008', 't_2', ['g_683190102'], 2, 'r_work'),
    mkAssign('s_31901_2012', 't_5', ['g_683190101'], 2, 'r_work'),
    mkAssign('s_31901_2012', 't_5', ['g_683190102'], 2, 'r_work'),
    mkAssign('s_31901_2017', 't_3', ['g_683190101'], 2, 'r_work'),
    mkAssign('s_31901_2017', 't_5', ['g_683190102'], 2, 'r_work'),
  ];

  return {
    institution,
    semesters,
    departments,
    teachers,
    studentGroups,
    subjects,
    rooms,
    assignments,
  };
}
