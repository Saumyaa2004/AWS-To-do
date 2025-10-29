import React, { useEffect, useState, useCallback } from 'react';
import './App.css';
import { signOut } from 'aws-amplify/auth';
import {
  createTask,
  getTasks,
  deleteTask,
  updateTask,
} from './api';

function TodoApp({ user, onLogout }) {
  const [tasks, setTasks] = useState([]);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    priority: '',
    tags: '',
  });

  const fetchTasks = useCallback(async () => {
    const result = await getTasks(user.userId);
    setTasks(result || []);
  }, [user.userId]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((f) => ({ ...f, [name]: value }));
  };

  const handleAddTask = async (e) => {
    e.preventDefault();
    await createTask({ ...formData, email: user.signInDetails.loginId, userId: user.userId });
    setFormData({ title: '', description: '', priority: '', tags: '' });
    fetchTasks();
  };

  const handleToggleStatus = async (task) => {
    await updateTask({ ...task, status: task.status === 'complete' ? 'incomplete' : 'complete' });
    fetchTasks();
  };

  const handleDelete = async (task) => {
    await deleteTask(task);
    fetchTasks();
  };

  const handleLogout = async () => {
    await signOut();
    onLogout();
  };

  return (
    <div className="todo-container">
      <button onClick={handleLogout}>Logout</button>
      <h2>My Tasks</h2>
      <form onSubmit={handleAddTask}>
        <input name="title" placeholder="Title" value={formData.title} onChange={handleChange} required />
        <input name="description" placeholder="Description" value={formData.description} onChange={handleChange} />
        <input name="priority" placeholder="Priority" value={formData.priority} onChange={handleChange} />
        <input name="tags" placeholder="#Tags" value={formData.tags} onChange={handleChange} />
        <button type="submit">Add</button>
      </form>
      <ul>
        {tasks.map((task) => (
          <li key={task.taskId}>
            <strong>{task.title}</strong> - {task.description} - {task.priority} - {task.tags}
            <button onClick={() => handleToggleStatus(task)}>
              {task.status === 'complete' ? 'Mark Incomplete' : 'Mark Complete'}
            </button>
            <button onClick={() => handleDelete(task)}>Delete</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default TodoApp;
