import React, { useState } from 'react';
import {
  HelpCircle,
  Mail,
  Phone,
  Clock,
  ShieldCheck,
  BookOpen,
  GraduationCap,
  CheckCircle2,
  Send,
  FileText,
  ChevronDown,
  ChevronUp,
  MapPin
} from 'lucide-react';

const SUPPORT_GUIDES = [
  {
    id: 'student-attendance-gate',
    role: 'Student',
    question: 'Why must my registration appear on the Teacher Attendance Sheet before I can log in?',
    answer:
      'Your Teacher registers your Student account with your Class Roll Number, 10-digit Registration Number, and Registered Email ID. Once your Teacher saves your enrollment onto the active Attendance Sheet (Class Roster), your private Student Portal unlocks automatically.'
  },
  {
    id: 'login-credentials',
    role: 'All Portals',
    question: 'What credentials are needed across Student, Teacher, and Admin Log in?',
    answer:
      'All three portals separate your 10-digit Registration Number from your Registered Email ID alongside your password (minimum 8 digits or characters). Check Remember Me to retain your active session in local storage.'
  },
  {
    id: 'forgot-password-otp',
    role: 'Recovery',
    question: 'How does Forgot Password with Email OTP work?',
    answer:
      'Open Forgot Password on your portal login screen, enter your 10-digit Registration Number and Registered Email ID, and enter the verification OTP (12345678 for local testing) or your present password to set a new 8+ digit/character password.'
  },
  {
    id: 'class-roster-meaning',
    role: 'Academics',
    question: 'What is the Class Roster & how does it link with Attendance and Results?',
    answer:
      'The Class Roster is the official batch directory listing every enrolled Student alongside their Class Roll Number, Section, Session, and 10-digit Registration Number. Teachers mark daily attendance and enter subject grades directly against the roster, while Students only see their own private records.'
  },
  {
    id: 'academic-years-admin',
    role: 'Governance',
    question: 'Who can add or edit Academic Years (2026-27 to 2050-51 & 50-year reverse), Classes, and Subjects?',
    answer:
      'Students and Teachers can freely select any Academic Year from the header or session selector, while adding/editing Academic Years, Classes, Subjects, and assigning Faculty Teachers is restricted exclusively to the Admin Governance portal.'
  }
];

export default function HelpSupportView({
  workspace = 'admin',
  authUser,
  onSubmitSupportTicket,
  onNavigate,
  showToast
}) {
  const [openFaqId, setOpenFaqId] = useState('student-attendance-gate');
  const [ticketForm, setTicketForm] = useState({
    category: 'Examination & Registration Support',
    subject: '',
    message: ''
  });
  const [submittedTickets, setSubmittedTickets] = useState([]);

  const handleSupportSubmit = (e) => {
    e.preventDefault();
    if (!ticketForm.subject.trim() || !ticketForm.message.trim()) return;
    const ticket = {
      id: `SUP-${Math.floor(1000 + Math.random() * 9000)}`,
      type: ticketForm.category,
      subject: ticketForm.subject.trim(),
      message: ticketForm.message.trim(),
      teacherName: authUser?.name || workspace,
      teacherRegNo: authUser?.regNo || '',
      status: 'pending',
      createdAt: new Date().toISOString()
    };
    setSubmittedTickets((prev) => [ticket, ...prev]);
    if (onSubmitSupportTicket) onSubmitSupportTicket(ticket);
    if (showToast) showToast(`Support ticket ${ticket.id} sent to University Help Desk.`);
    setTicketForm({ ...ticketForm, subject: '', message: '' });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Hero Header */}
      <section className="stu-welcome-banner" style={{ borderRadius: '22px', padding: '22px 24px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
            <span className="badge badge-purple">
              <HelpCircle size={12} />
              <span>University Support Desk</span>
            </span>
            <span className="badge badge-active">Live Portal Documentation</span>
          </div>
          <h1 style={{ margin: 0, fontFamily: 'var(--font-heading)', fontWeight: 600 }}>
            Help &amp; Support Center
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: '13.5px', color: 'var(--slate-500)' }}>
            Official university examination helpdesk, attendance sheet &amp; Students Details workflows, account assistance, and direct support tickets.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate && onNavigate('profile')}>
            <span>My Profile Details</span>
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => onNavigate && onNavigate('overview')}>
            <span>Back to Overview</span>
          </button>
        </div>
      </section>

      {/* Direct University Helpdesk Contacts */}
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '14px' }}>
        <div className="stat-card" style={{ padding: '18px', borderRadius: '18px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--primary-600)', fontWeight: 700, fontSize: '13px' }}>
            <Mail size={16} /> <span>Examination Helpdesk Email</span>
          </div>
          <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--slate-900)' }}>exam.support@globalialsd.edu</div>
          <div style={{ fontSize: '12px', color: 'var(--slate-500)' }}>Registration No., Admit Card &amp; Results inquiries</div>
        </div>

        <div className="stat-card" style={{ padding: '18px', borderRadius: '18px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#059669', fontWeight: 700, fontSize: '13px' }}>
            <Phone size={16} /> <span>Technical Portal Helpline</span>
          </div>
          <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--slate-900)' }}>+91 (033) 2321-0731 · Ext. 204</div>
          <div style={{ fontSize: '12px', color: 'var(--slate-500)' }}>Student Roster, Password Reset &amp; Faculty Support</div>
        </div>

        <div className="stat-card" style={{ padding: '18px', borderRadius: '18px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#d97706', fontWeight: 700, fontSize: '13px' }}>
            <Clock size={16} /> <span>Support Office Hours</span>
          </div>
          <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--slate-900)' }}>Mon – Sat · 10:00 AM – 6:00 PM</div>
          <div style={{ fontSize: '12px', color: 'var(--slate-500)' }}>Closed on University Gazetted Holidays</div>
        </div>

        <div className="stat-card" style={{ padding: '18px', borderRadius: '18px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--primary-600)', fontWeight: 700, fontSize: '13px' }}>
            <MapPin size={16} /> <span>Campus Support Wing</span>
          </div>
          <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--slate-900)' }}>Controller of Examinations Block</div>
          <div style={{ fontSize: '12px', color: 'var(--slate-500)' }}>GLOBAL IALSD Affiliated Campus Cell</div>
        </div>
      </section>

      {/* Main Content Grid: FAQs + Submit Support Ticket */}
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '18px', alignItems: 'start' }}>
        {/* Guides & FAQs */}
        <div className="stu-panel" style={{ padding: '20px', borderRadius: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <h2 style={{ margin: 0, fontFamily: 'var(--font-heading)', fontWeight: 600 }}>Portal Guides &amp; Common Questions</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {SUPPORT_GUIDES.map((faq) => {
              const isOpen = openFaqId === faq.id;
              return (
                <div
                  key={faq.id}
                  style={{
                    borderRadius: '14px',
                    border: '1px solid var(--border-light)',
                    background: 'var(--slate-50)',
                    overflow: 'hidden'
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqId(isOpen ? '' : faq.id)}
                    style={{
                      width: '100%',
                      padding: '12px 14px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                      textAlign: 'left',
                      fontWeight: 700,
                      fontSize: '13px',
                      color: 'var(--slate-900)'
                    }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span className="badge badge-purple" style={{ fontSize: '10px' }}>{faq.role}</span>
                      <span>{faq.question}</span>
                    </span>
                    {isOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                  </button>
                  {isOpen && (
                    <div style={{ padding: '0 14px 12px', fontSize: '12.5px', color: 'var(--slate-600)', lineHeight: 1.55 }}>
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div style={{ padding: '12px 14px', borderRadius: '14px', background: 'var(--primary-50)', border: '1px solid var(--primary-200)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--primary-700)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <ShieldCheck size={14} /> <span>Role Support Paths</span>
            </div>
            <div style={{ fontSize: '12px', color: 'var(--slate-700)', display: 'flex', flexDirection: 'column', gap: '3px' }}>
              <span><BookOpen size={11} /> <strong>Students:</strong> Contact your assigned Class Teacher for Attendance Sheet listing or assignment review.</span>
              <span><GraduationCap size={11} /> <strong>Teachers:</strong> Use Letters to Admin under Teacher Controls for Special Code or limit changes.</span>
              <span><FileText size={11} /> <strong>Admins:</strong> Review incoming requests in Governance &amp; Logs and Save as Default to commit vault changes.</span>
            </div>
          </div>
        </div>

        {/* Submit Support Request */}
        <div className="stu-panel" style={{ padding: '20px', borderRadius: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <h2 style={{ margin: 0, fontFamily: 'var(--font-heading)', fontWeight: 600 }}>Contact Support / Raise Ticket</h2>
          <form onSubmit={handleSupportSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div>
              <label className="auth-label" htmlFor="support-cat">Support Category</label>
              <select
                id="support-cat"
                className="select-input"
                style={{ width: '100%', marginTop: 4 }}
                value={ticketForm.category}
                onChange={(e) => setTicketForm({ ...ticketForm, category: e.target.value })}
              >
                <option value="Examination & Registration Support">Examination &amp; Registration Support</option>
                <option value="Attendance Sheet & Class Roster Sync">Attendance Sheet &amp; Class Roster Sync</option>
                <option value="Grade Card / Marksheet Query">Grade Card / Marksheet Query</option>
                <option value="Technical / UI & Password Assistance">Technical / UI &amp; Password Assistance</option>
              </select>
            </div>

            <div>
              <label className="auth-label" htmlFor="support-subj">Subject *</label>
              <input
                id="support-subj"
                type="text"
                className="text-input"
                style={{ width: '100%', marginTop: 4 }}
                value={ticketForm.subject}
                onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })}
                placeholder="Brief summary of your issue"
                required
              />
            </div>

            <div>
              <label className="auth-label" htmlFor="support-msg">Details *</label>
              <textarea
                id="support-msg"
                rows={4}
                className="textarea-input"
                style={{ width: '100%', marginTop: 4 }}
                value={ticketForm.message}
                onChange={(e) => setTicketForm({ ...ticketForm, message: e.target.value })}
                placeholder="Include your 10-digit Registration No., Academic Session, or relevant Class..."
                required
              />
            </div>

            <button type="submit" className="btn btn-primary btn-sm" style={{ alignSelf: 'flex-start' }}>
              <Send size={14} />
              <span>Submit Support Request</span>
            </button>
          </form>

          {submittedTickets.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', borderTop: '1px solid var(--border-light)', paddingTop: '10px' }}>
              <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--slate-600)' }}>Your Recent Support Requests</div>
              {submittedTickets.map((t) => (
                <div key={t.id} style={{ padding: '8px 10px', borderRadius: '10px', background: 'var(--slate-50)', border: '1px solid var(--border-light)', fontSize: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                    <span>{t.id} · {t.subject}</span>
                    <span className="badge badge-active"><CheckCircle2 size={11} /> Logged</span>
                  </div>
                  <div style={{ color: 'var(--slate-500)', marginTop: 2 }}>{t.type}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
