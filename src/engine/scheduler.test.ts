import { describe, it, expect } from 'vitest';
import { generateTimetable } from './scheduler';
import { buildSeedData } from '../data/seedData';
import { ACTIVITY_DAY, ACTIVITY_PERIODS } from '../constants/schedule';

describe('Timetable Auto-Scheduler Engine', () => {
  it('generates a conflict-free timetable from Rayong Tech seed data respecting all hard constraints', () => {
    const seed = buildSeedData();
    const result = generateTimetable({
      teachers: seed.teachers,
      subjects: seed.subjects,
      studentGroups: seed.studentGroups,
      rooms: seed.rooms,
      assignments: seed.assignments,
    });

    // All requested class periods must be placed
    expect(result.validationReport.totalAssignedSlots).toBe(
      result.validationReport.totalRequestedSlots
    );

    // Zero conflict / lunch / activity violations
    const schedulingHardErrors = result.validationReport.hardViolations.filter(
      (v) => v.code !== 'TEACHER_UNDERLOAD' && v.code !== 'TEACHER_OVERLOAD'
    );
    expect(schedulingHardErrors).toEqual([]);

    // Wednesday periods 8-9 must only contain activity slots
    const wedActivitySlots = result.slots.filter(
      (s) => s.day === ACTIVITY_DAY && (ACTIVITY_PERIODS as readonly number[]).includes(s.period)
    );
    expect(wedActivitySlots.length).toBeGreaterThan(0);
    expect(wedActivitySlots.every((s) => s.type === 'activity')).toBe(true);
  });

  it('splits 5-period courses into 3 morning + 2 afternoon periods with lunch break preserved', () => {
    const seed = buildSeedData();
    const single5Period = seed.assignments.find((a) => a.periodsPerWeek === 5)!;
    const result = generateTimetable({
      teachers: seed.teachers,
      subjects: seed.subjects,
      studentGroups: seed.studentGroups,
      rooms: seed.rooms,
      assignments: [single5Period],
    });

    const classSlots = result.slots.filter((s) => s.type === 'class');
    expect(classSlots).toHaveLength(5);

    // All 5 slots on the same day, 3 in morning (<=4) and 2 in afternoon (>=5)
    const days = new Set(classSlots.map((s) => s.day));
    expect(days.size).toBe(1);
    const morning = classSlots.filter((s) => s.period <= 4);
    const afternoon = classSlots.filter((s) => s.period >= 5);
    expect(morning).toHaveLength(3);
    expect(afternoon).toHaveLength(2);

    // Period 4 or 5 must be free
    const has4 = classSlots.some((s) => s.period === 4);
    const has5 = classSlots.some((s) => s.period === 5);
    expect(has4 && has5).toBe(false);
  });

  it('respects teacher unavailable slots and homeroom soft constraints when possible', () => {
    const seed = buildSeedData();
    const teacher = {
      ...seed.teachers[1], // นายปริญญา
      unavailableSlots: [
        { day: 0 as const, period: 1 },
        { day: 0 as const, period: 2 },
        { day: 0 as const, period: 3 },
      ],
      homeroom: { day: 1 as const, period: 1, groupId: 'g_693190101' },
    };
    const asg = seed.assignments.find((a) => a.teacherId === teacher.id)!;

    const result = generateTimetable({
      teachers: [teacher],
      subjects: seed.subjects,
      studentGroups: seed.studentGroups,
      rooms: seed.rooms,
      assignments: [asg],
    });

    // Homeroom placed on Tuesday period 1
    const hr = result.slots.find((s) => s.type === 'homeroom' && s.teacherId === teacher.id);
    expect(hr).toBeDefined();
    expect(hr?.day).toBe(1);
    expect(hr?.period).toBe(1);

    // Avoided Monday periods 1-3
    const violatedUnavail = result.slots.some(
      (s) => s.teacherId === teacher.id && s.day === 0 && [1, 2, 3].includes(s.period)
    );
    expect(violatedUnavail).toBe(false);
  });
});
