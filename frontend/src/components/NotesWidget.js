import React, { useState, useEffect } from 'react';
import { notesService } from '../services/notesService';
import '../styles/NotesWidget.css';
import { Plus, X } from 'lucide-react';

export default function NotesWidget() {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [newNote, setNewNote] = useState({ title: '', content: '' });

  useEffect(() => {
    fetchNotes();
  }, []);

  const fetchNotes = async () => {
    try {
      const data = await notesService.getAll();
      setNotes(data);
    } catch (error) {
      console.error('Failed to fetch notes:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newNote.title.trim()) return;

    try {
      await notesService.create(newNote.title, newNote.content);
      setNewNote({ title: '', content: '' });
      setShowForm(false);
      await fetchNotes();
    } catch (error) {
      console.error('Failed to create note:', error);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this note?')) return;

    try {
      await notesService.delete(id);
      await fetchNotes();
    } catch (error) {
      console.error('Failed to delete note:', error);
    }
  };

  return (
    <div className="widget notes-widget">
      <div className="widget-header">
        <h2>Notes</h2>
        <button
          className="btn-icon"
          onClick={() => setShowForm(!showForm)}
          title="Add note"
        >
          <Plus size={20} />
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="note-form">
          <input
            type="text"
            placeholder="Note title"
            value={newNote.title}
            onChange={(e) => setNewNote({ ...newNote, title: e.target.value })}
          />
          <textarea
            placeholder="Note content"
            value={newNote.content}
            onChange={(e) => setNewNote({ ...newNote, content: e.target.value })}
          />
          <button type="submit">Add Note</button>
        </form>
      )}

      {loading ? (
        <p>Loading notes...</p>
      ) : notes.length === 0 ? (
        <p className="empty-state">No notes yet</p>
      ) : (
        <div className="notes-list">
          {notes.map((note) => (
            <div key={note.id} className="note-item">
              <div className="note-header">
                <h3>{note.title}</h3>
                <button
                  className="btn-delete"
                  onClick={() => handleDelete(note.id)}
                  title="Delete note"
                >
                  <X size={16} />
                </button>
              </div>
              {note.content && <p>{note.content}</p>}
              <small>{new Date(note.created_at).toLocaleDateString()}</small>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
