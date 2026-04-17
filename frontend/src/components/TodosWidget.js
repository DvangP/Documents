import React, { useState, useEffect } from 'react';
import { todosService } from '../services/todosService';
import '../styles/TodosWidget.css';
import { Plus, X, Check } from 'lucide-react';

export default function TodosWidget() {
  const [todos, setTodos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [newTodo, setNewTodo] = useState({
    title: '',
    description: '',
    priority: 'medium',
    due_date: '',
  });

  useEffect(() => {
    fetchTodos();
  }, []);

  const fetchTodos = async () => {
    try {
      const data = await todosService.getAll();
      setTodos(data);
    } catch (error) {
      console.error('Failed to fetch todos:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newTodo.title.trim()) return;

    try {
      await todosService.create(
        newTodo.title,
        newTodo.description,
        newTodo.priority,
        newTodo.due_date
      );
      setNewTodo({ title: '', description: '', priority: 'medium', due_date: '' });
      setShowForm(false);
      await fetchTodos();
    } catch (error) {
      console.error('Failed to create todo:', error);
    }
  };

  const handleToggle = async (todo) => {
    try {
      // The backend accepts partial updates, so only the completed flag needs to be sent here.
      await todosService.update(todo.id, { completed: !todo.completed });
      await fetchTodos();
    } catch (error) {
      console.error('Failed to update todo:', error);
    }
  };

  const handleDelete = async (id) => {
    try {
      await todosService.delete(id);
      await fetchTodos();
    } catch (error) {
      console.error('Failed to delete todo:', error);
    }
  };

  // Derive the badge count from current state so it stays in sync with the rendered list.
  const pendingCount = todos.filter((t) => !t.completed).length;

  return (
    <div className="widget todos-widget">
      <div className="widget-header">
        <h2>Todos ({pendingCount})</h2>
        <button
          className="btn-icon"
          onClick={() => setShowForm(!showForm)}
          title="Add todo"
        >
          <Plus size={20} />
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="todo-form">
          <input
            type="text"
            placeholder="Todo title"
            value={newTodo.title}
            onChange={(e) => setNewTodo({ ...newTodo, title: e.target.value })}
            required
          />
          <textarea
            placeholder="Description (optional)"
            value={newTodo.description}
            onChange={(e) => setNewTodo({ ...newTodo, description: e.target.value })}
          />
          <div className="form-row">
            <select
              value={newTodo.priority}
              onChange={(e) => setNewTodo({ ...newTodo, priority: e.target.value })}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
            <input
              type="date"
              value={newTodo.due_date}
              onChange={(e) => setNewTodo({ ...newTodo, due_date: e.target.value })}
            />
          </div>
          <button type="submit">Add Todo</button>
        </form>
      )}

      {loading ? (
        <p>Loading todos...</p>
      ) : todos.length === 0 ? (
        <p className="empty-state">No todos yet</p>
      ) : (
        <div className="todos-list">
          {todos.map((todo) => (
            <div key={todo.id} className={`todo-item ${todo.completed ? 'completed' : ''}`}>
              <button
                className="btn-check"
                onClick={() => handleToggle(todo)}
                title={todo.completed ? 'Mark as pending' : 'Mark as complete'}
              >
                {todo.completed && <Check size={18} />}
              </button>
              <div className="todo-content">
                <h4>{todo.title}</h4>
                {todo.description && <p>{todo.description}</p>}
                <div className="todo-meta">
                  <span className={`priority ${todo.priority}`}>{todo.priority}</span>
                  {todo.due_date && <span>{new Date(todo.due_date).toLocaleDateString()}</span>}
                </div>
              </div>
              <button
                className="btn-delete"
                onClick={() => handleDelete(todo.id)}
                title="Delete todo"
              >
                <X size={16} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
