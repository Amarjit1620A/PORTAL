import React, { useState, useEffect } from 'react';
import './Modals.css';
import { X, Check, Clock, Calendar } from 'lucide-react';

export default function EditScheduleModal({
  isOpen,
  onClose,
  blockData,
  onSaveBlock,
  sections = [],
  academicSessions = [],
  courses = []
}) {
  const [subject, setSubject] = useState('');
  const [room, setRoom] = useState('Room 204');
  const [periodName, setPeriodName] = useState('');
  const [timeSlot, setTimeSlot] = useState('');
  const [targetClass, setTargetClass] = useState('Grade 10-A');
  const [targetSession, setTargetSession] = useState('Fall 2026');

  useEffect(() => {
    if (blockData) {
      setSubject(blockData.subject || '');
      setRoom(blockData.room || 'Room 204');
      const rawPeriod = String(blockData.period || '');
      const match = rawPeriod.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
      if (match) {
        setPeriodName(match[1].trim());
        setTimeSlot(match[2].trim());
      } else {
        setPeriodName(rawPeriod);
        setTimeSlot('');
      }
      setTargetClass(blockData.targetClass || 'Grade 10-A');
      setTargetSession(blockData.targetSession || 'Fall 2026');
    }
  }, [blockData]);

  if (!isOpen || !blockData) return null;

  const classOptions = Array.from(
    new Set([
      targetClass,
      ...sections.map((s) => s.name || s.section).filter(Boolean),
      'Class 5-A',
      'Class 5-B',
      'Class 5-C',
      'Class 6-A',
      'Class 6-B',
      'Class 6-C',
      'Class 7-A',
      'Class 7-B',
      'Class 7-C',
      'Class 8-A',
      'Class 8-B',
      'Class 8-C',
      'Class 9-A',
      'Class 9-B',
      'Class 9-C',
      'Class 10-A',
      'Class 10-B',
      'Class 10-C'
    ])
  );
  const sessionOptions = Array.from(new Set([targetSession, ...academicSessions].filter(Boolean)));
  const subjectSuggestions = Array.from(new Set(courses.map((c) => c.name || c.title).filter(Boolean)));

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanPeriod = periodName.trim();
    const cleanSlot = timeSlot.trim();
    const combinedPeriod = cleanSlot ? `${cleanPeriod} (${cleanSlot})` : cleanPeriod || blockData.period;
    onSaveBlock({
      ...blockData,
      targetClass: targetClass.trim(),
      targetSession: targetSession.trim(),
      subject: subject.trim(),
      room: room.trim(),
      period: combinedPeriod
    });
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-wrap">
            <div className="modal-icon-badge">
              <Calendar size={18} />
            </div>
            <div>
              <h2 className="modal-title">Edit Timetable Period</h2>
              <p className="modal-subtitle">{blockData.day} · {blockData.period}</p>
            </div>
          </div>
          <button className="modal-close-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div className="form-group">
              <label className="form-label">Class / Section *</label>
              <select
                className="select-input"
                value={targetClass}
                onChange={(e) => setTargetClass(e.target.value)}
                required
              >
                {classOptions.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Academic Session *</label>
              <select
                className="select-input"
                value={targetSession}
                onChange={(e) => setTargetSession(e.target.value)}
                required
              >
                {sessionOptions.map((ses) => (
                  <option key={ses} value={ses}>
                    {ses}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div className="form-group">
              <label className="form-label">Period *</label>
              <input
                type="text"
                className="text-input"
                value={periodName}
                onChange={(e) => setPeriodName(e.target.value)}
                placeholder="e.g. Period 1"
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Time Slot *</label>
              <input
                type="text"
                className="text-input"
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                placeholder="e.g. 08:30 - 09:15"
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Subject *</label>
            <input
              type="text"
              list="schedule-subject-suggestions"
              className="text-input"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Mathematics or Physics Lab"
              required
            />
            <datalist id="schedule-subject-suggestions">
              {subjectSuggestions.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </div>

          <div className="form-group">
            <label className="form-label">Assigned Room / Lab *</label>
            <input
              type="text"
              className="text-input"
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              placeholder="e.g. Room 204 or Lab 3"
              required
            />
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              <Check size={16} />
              <span>Update Period</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
