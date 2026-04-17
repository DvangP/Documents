import React, { useState, useEffect, useCallback } from 'react';
import { calendarService } from '../services/calendarService';
import '../styles/CalendarWidget.css';
import { Plus, X, ChevronLeft, ChevronRight } from 'lucide-react';

export default function CalendarWidget() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [newEvent, setNewEvent] = useState({
    title: '',
    description: '',
    date: '',
    time: '',
    duration_minutes: 60,
  });

  const fetchEvents = useCallback(async () => {
    try {
      // Fetch one month at a time because the widget only renders the active month.
      const startDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1)
        .toISOString()
        .split('T')[0];
      const endDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0)
        .toISOString()
        .split('T')[0];

      const data = await calendarService.getRange(startDate, endDate);
      setEvents(data);
    } catch (error) {
      console.error('Failed to fetch events:', error);
    } finally {
      setLoading(false);
    }
  }, [currentDate]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newEvent.title.trim() || !newEvent.date) return;

    try {
      await calendarService.create(
        newEvent.title,
        newEvent.description,
        newEvent.date,
        newEvent.time,
        newEvent.duration_minutes
      );
      setNewEvent({
        title: '',
        description: '',
        date: '',
        time: '',
        duration_minutes: 60,
      });
      setShowForm(false);
      await fetchEvents();
    } catch (error) {
      console.error('Failed to create event:', error);
    }
  };

  const handleDelete = async (id) => {
    try {
      await calendarService.delete(id);
      await fetchEvents();
    } catch (error) {
      console.error('Failed to delete event:', error);
    }
  };

  const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
  const firstDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay();
  const monthName = currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  return (
    <div className="widget calendar-widget">
      <div className="widget-header">
        <h2>Calendar</h2>
        <button className="btn-icon" onClick={() => setShowForm(!showForm)} title="Add event">
          <Plus size={20} />
        </button>
      </div>

      <div className="calendar-header">
        <button onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1))}>
          <ChevronLeft size={20} />
        </button>
        <h3>{monthName}</h3>
        <button onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1))}>
          <ChevronRight size={20} />
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="event-form">
          <input
            type="text"
            placeholder="Event title"
            value={newEvent.title}
            onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })}
            required
          />
          <textarea
            placeholder="Description (optional)"
            value={newEvent.description}
            onChange={(e) => setNewEvent({ ...newEvent, description: e.target.value })}
          />
          <input
            type="date"
            value={newEvent.date}
            onChange={(e) => setNewEvent({ ...newEvent, date: e.target.value })}
            required
          />
          <input
            type="time"
            value={newEvent.time}
            onChange={(e) => setNewEvent({ ...newEvent, time: e.target.value })}
          />
          <button type="submit">Add Event</button>
        </form>
      )}

      <div className="calendar-days">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
          <div key={day} className="day-header">
            {day}
          </div>
        ))}
        {Array.from({ length: firstDayOfMonth }).map((_, i) => (
          <div key={`empty-${i}`} className="calendar-day empty"></div>
        ))}
        {Array.from({ length: daysInMonth }).map((_, i) => {
          const day = i + 1;
          const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
          // This per-day filter is simple and fine for small datasets, but could get expensive with many events.
          const dayEvents = events.filter((e) => e.date === dateStr);

          return (
            <div key={day} className="calendar-day">
              <div className="day-number">{day}</div>
              <div className="day-events">
                {dayEvents.slice(0, 2).map((event) => (
                  <div key={event.id} className="event-dot" title={event.title}></div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="upcoming-events">
        <h4>Upcoming Events</h4>
        {loading ? (
          <p>Loading...</p>
        ) : events.length === 0 ? (
          <p className="empty-state">No events this month</p>
        ) : (
          <div className="events-list">
            {events.slice(0, 5).map((event) => (
              <div key={event.id} className="event-item">
                <div className="event-info">
                  <strong>{event.title}</strong>
                  <small>{event.date} {event.time || ''}</small>
                </div>
                <button
                  className="btn-delete"
                  onClick={() => handleDelete(event.id)}
                  title="Delete event"
                >
                  <X size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
