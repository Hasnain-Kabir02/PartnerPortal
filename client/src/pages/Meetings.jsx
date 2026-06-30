import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Calendar as CalendarIcon, List, Plus, X, Video, Users as UsersIcon, Clock, ArrowRight } from 'lucide-react';

const Meetings = ({ searchTerm }) => {
  const { user, API_URL } = useAuth();
  const [meetings, setMeetings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('calendar'); // 'calendar' or 'list'
  
  // Date states for Calendar
  const [currentDate, setCurrentDate] = useState(new Date());
  
  // Modal states
  const [showAddModal, setShowAddModal] = useState(false);
  const [leads, setLeads] = useState([]);
  
  // Form fields
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [attendeeEmail, setAttendeeEmail] = useState('');
  const [attendeesList, setAttendeesList] = useState([]);
  const [notes, setNotes] = useState('');
  const [linkedLeadId, setLinkedLeadId] = useState('');
  const [formError, setFormError] = useState('');

  const fetchMeetings = async () => {
    try {
      const res = await fetch(`${API_URL}/meetings`, { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setMeetings(data.meetings);
      }
    } catch (err) {
      console.error('Error fetching meetings:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchLeads = async () => {
    if (user?.role !== 'psm') return;
    try {
      const res = await fetch(`${API_URL}/leads`, { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setLeads(data.leads);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchMeetings();
    fetchLeads();
  }, []);

  const handleAddAttendee = () => {
    if (attendeeEmail.trim() && !attendeesList.includes(attendeeEmail.trim())) {
      setAttendeesList([...attendeesList, attendeeEmail.trim()]);
      setAttendeeEmail('');
    }
  };

  const handleRemoveAttendee = (emailToRemove) => {
    setAttendeesList(attendeesList.filter(email => email !== emailToRemove));
  };

  const handleScheduleMeeting = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!title || !date || !time) {
      setFormError('Title, date, and time are required.');
      return;
    }

    if (attendeesList.length === 0) {
      setFormError('At least one attendee must be added.');
      return;
    }

    // Always include current user email in attendees
    const completeAttendees = [...new Set([...attendeesList, user.email])];

    try {
      const res = await fetch(`${API_URL}/meetings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          date,
          time,
          attendees: completeAttendees,
          notes,
          lead_id: linkedLeadId ? parseInt(linkedLeadId) : null
        }),
        credentials: 'include',
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || 'Failed to schedule meeting.');
      }

      // Reset form
      setTitle('');
      setDate('');
      setTime('');
      setAttendeesList([]);
      setNotes('');
      setLinkedLeadId('');
      setShowAddModal(false);
      
      // Refresh list
      fetchMeetings();
    } catch (err) {
      setFormError(err.message);
    }
  };

  // Calendar calculations
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const getDaysInMonth = (y, m) => new Date(y, m + 1, 0).getDate();
  const getFirstDayOfMonth = (y, m) => new Date(y, m, 1).getDay();

  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const getMeetingsForDay = (day) => {
    return meetings.filter(m => {
      const meetDate = new Date(m.date);
      return (
        meetDate.getDate() === day &&
        meetDate.getMonth() === month &&
        meetDate.getFullYear() === year
      );
    });
  };

  const filteredMeetings = meetings.filter(m => {
    const term = (searchTerm || '').toLowerCase();
    return (
      m.title.toLowerCase().includes(term) ||
      (m.notes && m.notes.toLowerCase().includes(term)) ||
      (m.lead_company && m.lead_company.toLowerCase().includes(term))
    );
  });

  return (
    <div className="space-y-6 text-left">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-800 dark:text-gray-100">Meetings Scheduler</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Coordinate meetings and reviews with enterprise accounts.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="bg-gray-100 dark:bg-gray-900 border border-gray-200 dark:border-gray-850 p-1 rounded-xl flex gap-1">
            <button
              onClick={() => setViewMode('calendar')}
              className={`p-2 rounded-lg cursor-pointer ${
                viewMode === 'calendar' ? 'bg-white dark:bg-gray-850 text-primary shadow' : 'text-gray-400'
              }`}
              title="Calendar grid"
            >
              <CalendarIcon className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-2 rounded-lg cursor-pointer ${
                viewMode === 'list' ? 'bg-white dark:bg-gray-850 text-primary shadow' : 'text-gray-400'
              }`}
              title="List view"
            >
              <List className="w-4 h-4" />
            </button>
          </div>

          {user?.role === 'psm' && (
            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-primary to-[#00a2ff] hover:from-primary-hover text-gray-950 font-bold text-xs rounded-xl shadow-md cursor-pointer active:scale-[0.98] transition-all duration-150"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>Schedule Sync</span>
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-96 text-gray-500 dark:text-gray-400">
          Loading schedule...
        </div>
      ) : viewMode === 'calendar' ? (
        // Calendar Grid
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-6 shadow-sm">
          {/* Calendar Header Navigation */}
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-base font-bold text-gray-850 dark:text-gray-100">
              {monthNames[month]} {year}
            </h3>
            <div className="flex gap-2">
              <button 
                onClick={handlePrevMonth}
                className="p-1.5 rounded-lg border border-gray-200 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-850 text-gray-600 dark:text-gray-400 cursor-pointer"
              >
                &larr;
              </button>
              <button 
                onClick={handleNextMonth}
                className="p-1.5 rounded-lg border border-gray-200 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-850 text-gray-600 dark:text-gray-400 cursor-pointer"
              >
                &rarr;
              </button>
            </div>
          </div>

          {/* Calendar Day Labels */}
          <div className="grid grid-cols-7 gap-2 text-center text-xs font-bold text-gray-400 dark:text-gray-500 mb-2">
            <span>Sun</span>
            <span>Mon</span>
            <span>Tue</span>
            <span>Wed</span>
            <span>Thu</span>
            <span>Fri</span>
            <span>Sat</span>
          </div>

          {/* Calendar Grid Cells */}
          <div className="grid grid-cols-7 gap-2">
            {/* Empty days from previous month */}
            {Array.from({ length: firstDay }).map((_, i) => (
              <div key={`empty-${i}`} className="h-24 bg-gray-50/20 dark:bg-gray-950/10 rounded-xl border border-transparent"></div>
            ))}
            
            {/* Days of current month */}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const dayNum = i + 1;
              const dayMeetings = getMeetingsForDay(dayNum);
              const isToday = 
                new Date().getDate() === dayNum &&
                new Date().getMonth() === month &&
                new Date().getFullYear() === year;

              return (
                <div
                  key={`day-${dayNum}`}
                  className={`h-24 p-2 rounded-xl border flex flex-col justify-between text-left transition-all duration-150 ${
                    isToday
                      ? 'border-primary bg-primary/5 dark:bg-primary/5'
                      : 'border-gray-200 dark:border-gray-850 hover:border-gray-300 dark:hover:border-gray-800 bg-gray-50/20 dark:bg-gray-900/10'
                  }`}
                >
                  <span className={`text-[10px] font-bold ${isToday ? 'text-primary' : 'text-gray-400 dark:text-gray-500'}`}>
                    {dayNum}
                  </span>
                  
                  {/* Meeting dots */}
                  {dayMeetings.length > 0 && (
                    <div className="space-y-1 overflow-hidden">
                      {dayMeetings.slice(0, 2).map((m) => (
                        <div 
                          key={m.id}
                          className="px-1.5 py-0.5 bg-primary/20 text-primary border border-primary/30 rounded text-[9px] font-bold truncate"
                          title={`${m.title} (${m.time})`}
                        >
                          {m.title}
                        </div>
                      ))}
                      {dayMeetings.length > 2 && (
                        <div className="text-[8px] text-gray-400 font-bold pl-1">
                          +{dayMeetings.length - 2} more
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        // List View of Meetings
        <div className="space-y-4">
          {filteredMeetings.length === 0 ? (
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-12 text-center text-gray-400 dark:text-gray-500 text-xs">
              No meetings scheduled.
            </div>
          ) : (
            filteredMeetings.map((meet) => (
              <div 
                key={meet.id}
                className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 text-left shadow-sm hover:border-primary/30 dark:hover:border-primary/30 transition-all duration-200"
              >
                <div className="flex items-start gap-4">
                  <div className="p-3 bg-primary/10 rounded-xl text-primary flex-shrink-0">
                    <Video className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-gray-800 dark:text-gray-200">{meet.title}</h4>
                    {meet.lead_company && (
                      <span className="text-[10px] bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-1.5 py-0.5 rounded font-bold uppercase mt-1.5 inline-block">
                        Deal: {meet.lead_company}
                      </span>
                    )}
                    {meet.notes && (
                      <p className="text-xs text-gray-400 dark:text-gray-500 mt-2 max-w-lg leading-relaxed">
                        {meet.notes}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row md:flex-col gap-3 justify-between items-start md:items-end border-t border-gray-100 dark:border-gray-850 pt-3 md:pt-0 md:border-0">
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 text-xs text-gray-700 dark:text-gray-300 font-semibold">
                      <Clock className="w-3.5 h-3.5 text-primary" />
                      <span>{new Date(meet.date).toLocaleDateString()} at {meet.time.slice(0, 5)}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[10px] text-gray-400 dark:text-gray-500 font-medium">
                      <UsersIcon className="w-3.5 h-3.5" />
                      <span>{meet.attendees.length} Attendees</span>
                    </div>
                  </div>
                  <span className="text-[10px] text-green-500 bg-green-500/10 border border-green-500/20 px-2 py-0.5 rounded font-bold uppercase">
                    {meet.status.toLowerCase()}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Schedule Meeting Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl w-full max-w-md p-6 relative shadow-2xl space-y-4">
            <button
              onClick={() => setShowAddModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="text-left">
              <h3 className="text-base font-bold text-gray-800 dark:text-gray-100">Schedule Sync Meeting</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Book calendar sessions for account review or requirements kickoff.</p>
            </div>

            {formError && (
              <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/30 rounded-xl p-3 text-xs text-red-400">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleScheduleMeeting} className="space-y-4 text-left">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-500 dark:text-gray-400">Meeting Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Kickoff sync or progress review"
                  className="px-3.5 py-2.5 text-xs bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl focus:border-primary focus:outline-none text-gray-800 dark:text-gray-200"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-gray-500 dark:text-gray-400">Date</label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="px-3.5 py-2.5 text-xs bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl focus:border-primary focus:outline-none text-gray-800 dark:text-gray-200"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-gray-500 dark:text-gray-400">Time</label>
                  <input
                    type="time"
                    required
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="px-3.5 py-2.5 text-xs bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl focus:border-primary focus:outline-none text-gray-800 dark:text-gray-200"
                  />
                </div>
              </div>

              {/* Linked Deal */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-500 dark:text-gray-400">Link to Deal Pipeline (Optional)</label>
                <select
                  value={linkedLeadId}
                  onChange={(e) => setLinkedLeadId(e.target.value)}
                  className="px-3.5 py-2.5 text-xs bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl focus:border-primary focus:outline-none text-gray-800 dark:text-gray-200"
                >
                  <option value="">Do not link to deal</option>
                  {leads.map(l => (
                    <option key={l.id} value={l.id}>{l.company} ({l.name})</option>
                  ))}
                </select>
              </div>

              {/* Attendees array selection */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-gray-500 dark:text-gray-400">Add Attendees (Emails)</label>
                <div className="flex gap-2">
                  <input
                    type="email"
                    value={attendeeEmail}
                    onChange={(e) => setAttendeeEmail(e.target.value)}
                    placeholder="attendee@example.com"
                    className="flex-1 px-3.5 py-2.5 text-xs bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl focus:border-primary focus:outline-none text-gray-800 dark:text-gray-200"
                  />
                  <button
                    type="button"
                    onClick={handleAddAttendee}
                    className="px-4 py-2.5 bg-gray-900 hover:bg-gray-800 text-white font-bold text-xs rounded-xl border border-gray-800 cursor-pointer"
                  >
                    Add
                  </button>
                </div>

                {/* Attendees list rendering */}
                {attendeesList.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {attendeesList.map((email) => (
                      <span 
                        key={email}
                        className="flex items-center gap-1 px-2 py-1 bg-primary/10 text-primary border border-primary/20 rounded-lg text-[10px] font-semibold"
                      >
                        <span className="truncate max-w-[120px]">{email}</span>
                        <X 
                          className="w-3 h-3 text-red-400 hover:text-red-500 cursor-pointer" 
                          onClick={() => handleRemoveAttendee(email)}
                        />
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-500 dark:text-gray-400">Notes / Details</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Meeting agenda, details, conference links..."
                  rows="3"
                  className="px-3.5 py-2.5 text-xs bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800 rounded-xl focus:border-primary focus:outline-none text-gray-800 dark:text-gray-200 resize-none"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-gradient-to-r from-primary to-[#00a2ff] hover:from-primary-hover text-gray-950 font-bold text-xs rounded-xl shadow-lg shadow-primary/20 cursor-pointer active:scale-[0.98] transition-all duration-150 mt-4"
              >
                Schedule Sync
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Meetings;
