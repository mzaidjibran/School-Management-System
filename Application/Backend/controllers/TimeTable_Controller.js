import TimeTable from "../models/TimeTable_model.js";
import Teacher from "../models/Teacher_Model.js";
import Class from "../models/Class_Model.js";

// Helper to convert time strings ("09:00", "09:00 AM", "01:30 PM", "14:00") to minutes from midnight
const parseTimeToMinutes = (timeStr) => {
  if (!timeStr) return null;
  const str = String(timeStr).trim();
  const match = str.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!match) return null;
  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const meridiem = match[3] ? match[3].toUpperCase() : null;

  if (meridiem === "PM" && hours < 12) hours += 12;
  if (meridiem === "AM" && hours === 12) hours = 0;

  return hours * 60 + minutes;
};

// Returns true if [startA, endA] overlaps with [startB, endB]
const timesOverlap = (startA, endA, startB, endB) => {
  const sA = parseTimeToMinutes(startA);
  const eA = parseTimeToMinutes(endA);
  const sB = parseTimeToMinutes(startB);
  const eB = parseTimeToMinutes(endB);
  if (sA === null || eA === null || sB === null || eB === null) return false;
  return sA < eB && sB < eA;
};

// ─── Create or Update Timetable (upsert per class+day+session with Teacher & Room Conflict Validation) ───
export const createOrUpdateTimetable = async (req, res) => {
  try {
    const { class: classId, day, session, periods = [] } = req.body;
    if (!classId || !day) {
      return res.status(400).json({ success: false, message: "Class and day are required" });
    }

    req.body.createdBy = req.userId;
    if (req.headers["x-branch-id"]) req.body.branch = req.headers["x-branch-id"];
    if (req.headers["x-section"]) req.body.schoolSection = req.headers["x-section"];

    // ── 1. Check for Internal Overlaps within the periods submitted for this class ──
    for (let i = 0; i < periods.length; i++) {
      for (let j = i + 1; j < periods.length; j++) {
        const p1 = periods[i];
        const p2 = periods[j];
        if (p1.teacher && p2.teacher && String(p1.teacher) === String(p2.teacher)) {
          if (timesOverlap(p1.startTime, p1.endTime, p2.startTime, p2.endTime)) {
            const teacherDoc = await Teacher.findById(p1.teacher).select("name");
            const teacherName = teacherDoc?.name || "The selected teacher";
            return res.status(400).json({
              success: false,
              conflict: true,
              message: `Schedule Conflict: ${teacherName} is assigned to multiple overlapping slots (${p1.startTime}-${p1.endTime} and ${p2.startTime}-${p2.endTime}) on ${day}.`,
            });
          }
        }
      }
    }

    // ── 2. Check for External Conflicts with Other Classes on the Same Day ──
    const teacherIds = periods
      .filter((p) => p.teacher)
      .map((p) => String(p.teacher?._id || p.teacher));

    if (teacherIds.length > 0) {
      const conflictQuery = {
        createdBy: req.userId,
        day,
        isActive: true,
        class: { $ne: classId },
        "periods.teacher": { $in: teacherIds },
      };
      if (req.headers["x-branch-id"]) conflictQuery.branch = req.headers["x-branch-id"];
      if (session) conflictQuery.session = session;

      const otherTimetables = await TimeTable.find(conflictQuery)
        .populate("class", "name section")
        .populate("periods.teacher", "name");

      for (const p of periods) {
        if (!p.teacher) continue;
        const targetTeacherId = String(p.teacher?._id || p.teacher);

        for (const otherTt of otherTimetables) {
          for (const op of otherTt.periods || []) {
            const otherTeacherId = String(op.teacher?._id || op.teacher);
            if (otherTeacherId === targetTeacherId) {
              if (timesOverlap(p.startTime, p.endTime, op.startTime, op.endTime)) {
                const teacherName = op.teacher?.name || "The selected teacher";
                const otherClassName = otherTt.class
                  ? `${otherTt.class.name}${otherTt.class.section ? ` (${otherTt.class.section})` : ""}`
                  : "another class";

                return res.status(400).json({
                  success: false,
                  conflict: true,
                  message: `Schedule Conflict: ${teacherName} is already assigned to ${otherClassName} on ${day} from ${op.startTime} to ${op.endTime} for "${op.subject}". A teacher cannot be scheduled for two different classes at the same time.`,
                });
              }
            }
          }
        }
      }

      // Check Room Conflict with other classes
      for (const p of periods) {
        if (!p.room || !p.room.trim()) continue;
        const targetRoom = p.room.trim().toLowerCase();

        for (const otherTt of otherTimetables) {
          for (const op of otherTt.periods || []) {
            if (op.room && op.room.trim().toLowerCase() === targetRoom) {
              if (timesOverlap(p.startTime, p.endTime, op.startTime, op.endTime)) {
                const otherClassName = otherTt.class
                  ? `${otherTt.class.name}${otherTt.class.section ? ` (${otherTt.class.section})` : ""}`
                  : "another class";
                return res.status(400).json({
                  success: false,
                  conflict: true,
                  message: `Room Conflict: Room "${p.room}" is already allocated to ${otherClassName} on ${day} from ${op.startTime} to ${op.endTime} for "${op.subject}".`,
                });
              }
            }
          }
        }
      }
    }

    const query = { class: classId, day, session, createdBy: req.userId };
    if (req.headers["x-branch-id"]) query.branch = req.headers["x-branch-id"];
    if (req.headers["x-section"]) query.schoolSection = req.headers["x-section"];

    const timetable = await TimeTable.findOneAndUpdate(
      query,
      { ...req.body },
      { upsert: true, new: true, runValidators: true }
    );

    res.status(201).json({
      success: true,
      message: "Timetable saved",
      timetable,
    });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

// ─── Get All Timetables (School Overview) ─────────────────────────
export const getAllTimetables = async (req, res) => {
  try {
    const filter = { isActive: true, createdBy: req.userId };
    if (req.headers["x-branch-id"]) filter.branch = req.headers["x-branch-id"];
    if (req.headers["x-section"]) filter.schoolSection = req.headers["x-section"];

    const timetables = await TimeTable.find(filter)
      .populate("class", "name section")
      .populate("periods.teacher", "name")
      .sort({ day: 1 });

    const dayOrder = [
      "Monday", "Tuesday", "Wednesday",
      "Thursday", "Friday", "Saturday",
    ];
    timetables.sort(
      (a, b) => dayOrder.indexOf(a.day) - dayOrder.indexOf(b.day)
    );

    res.json({ success: true, count: timetables.length, data: timetables, timetables });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── Get All Timetable Entries For A Class ────────────────────────
export const getClassTimetable = async (req, res) => {
  try {
    const { classId } = req.params;
    const { session } = req.query;

    const filter = { class: classId, isActive: true, createdBy: req.userId };
    if (session) filter.session = session;
    if (req.headers["x-branch-id"]) filter.branch = req.headers["x-branch-id"];
    if (req.headers["x-section"]) filter.schoolSection = req.headers["x-section"];

    const timetable = await TimeTable.find(filter)
      .populate("class", "name section")
      .populate("periods.teacher", "name")
      .sort({ day: 1 });

    // Sort by proper day order
    const dayOrder = [
      "Monday", "Tuesday", "Wednesday",
      "Thursday", "Friday", "Saturday",
    ];
    timetable.sort(
      (a, b) => dayOrder.indexOf(a.day) - dayOrder.indexOf(b.day)
    );

    res.json({ success: true, timetable });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── Get Today's Timetable For A Class ────────────────────────────
export const getTodayTimetable = async (req, res) => {
  try {
    const { classId } = req.params;
    const days = [
      "Sunday", "Monday", "Tuesday",
      "Wednesday", "Thursday", "Friday", "Saturday",
    ];
    const today = days[new Date().getDay()];
    const { session } = req.query;

    const filter = { class: classId, day: today, isActive: true, createdBy: req.userId };
    if (session) filter.session = session;
    if (req.headers["x-branch-id"]) filter.branch = req.headers["x-branch-id"];
    if (req.headers["x-section"]) filter.schoolSection = req.headers["x-section"];

    const timetable = await TimeTable.findOne(filter).populate(
      "periods.teacher",
      "name"
    );

    if (!timetable) {
      return res.json({ success: true, day: today, periods: [] });
    }

    // Find current and next period
    const now = new Date();
    const currentTime = `${now.getHours().toString().padStart(2, "0")}:${now
      .getMinutes()
      .toString()
      .padStart(2, "0")}`;

    const periods = timetable.periods.sort((a, b) =>
      a.startTime.localeCompare(b.startTime)
    );
    const currentPeriod = periods.find(
      (p) => p.startTime <= currentTime && p.endTime > currentTime
    );
    const nextPeriod = periods.find((p) => p.startTime > currentTime);

    res.json({
      success: true,
      day: today,
      timetable,
      currentPeriod,
      nextPeriod,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── Get Timetable For A Specific Teacher ────────────────────────
export const getTeacherTimetable = async (req, res) => {
  try {
    const { teacherId } = req.params;
    const { session } = req.query;

    const filter = { "periods.teacher": teacherId, isActive: true, createdBy: req.userId };
    if (session) filter.session = session;
    if (req.headers["x-branch-id"]) filter.branch = req.headers["x-branch-id"];
    if (req.headers["x-section"]) filter.schoolSection = req.headers["x-section"];

    const timetables = await TimeTable.find(filter).populate(
      "class",
      "name section"
    );

    res.json({ success: true, timetables });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── Delete A Timetable Entry By ID ──────────────────────────────
export const deleteTimetable = async (req, res) => {
  try {
    const query = { _id: req.params.id, createdBy: req.userId };
    if (req.headers["x-branch-id"]) query.branch = req.headers["x-branch-id"];
    if (req.headers["x-section"]) query.schoolSection = req.headers["x-section"];

    const deleted = await TimeTable.findOneAndDelete(query);
    if (!deleted) {
      return res
        .status(404)
        .json({ success: false, message: "Timetable not found" });
    }
    res.json({ success: true, message: "Timetable deleted" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};