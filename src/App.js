import React, { useEffect, useState, useCallback } from 'react';
import { Amplify } from 'aws-amplify';
import { signOut, fetchAuthSession, getCurrentUser } from 'aws-amplify/auth';
import awsConfig from './awsConfig';
import AuthForm from './AuthForm';
import axios from 'axios';
import './App.css';

Amplify.configure(awsConfig);

const API_URL = "https://613scn2pm2.execute-api.us-west-2.amazonaws.com/prod";

// Add axios interceptor for debugging
axios.interceptors.request.use(request => {
  console.log('Request Headers:', request.headers);
  console.log('Request URL:', request.url);
  console.log('Request Method:', request.method);
  return request;
});

function App() {
  const [user, setUser] = useState(null);
  const [task, setTask] = useState("");
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Check for existing authenticated user on mount
  useEffect(() => {
    const checkAuthState = async () => {
      try {
        const currentUser = await getCurrentUser();
        const session = await fetchAuthSession();
        
        if (session.tokens?.idToken) {
          // Ensure we're getting the token value as a string
          const idToken = typeof session.tokens.idToken === 'string'
            ? session.tokens.idToken
            : session.tokens.idToken.toString();
          
          console.log('Found existing authenticated user:', currentUser);
          console.log('Token type:', typeof idToken, 'length:', idToken.length);
          
          // Only set user if we have a valid string token
          if (typeof idToken === 'string' && idToken.length > 0) {
            setUser({
              userId: currentUser.userId || currentUser.username,
              email: currentUser.username,
              token: idToken
            });
          } else {
            console.error('Invalid token format');
            setUser(null);
          }
        } else {
          console.log('No valid session found');
          setUser(null);
        }
      } catch (err) {
        console.log('No authenticated user found:', err);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    checkAuthState();
  }, []);

  // Debug log when user state changes
  useEffect(() => {
    if (user) {
      console.log('User State:', {
        userId: user.userId,
        email: user.email,
        tokenExists: !!user.token,
        tokenLength: user.token?.length,
        tokenType: typeof user.token
      });
    }
  }, [user]);

  const fetchTasks = useCallback(async () => {
    if (!user?.userId || !user?.token) {
      console.log('Missing user info:', { userId: !!user?.userId, token: !!user?.token });
      return;
    }
    setLoading(true);
    setError(null);
    try {
      console.log('Fetching tasks for userId:', user.userId);
      const res = await axios.get(`${API_URL}/tasks?userId=${user.userId}`, {
        headers: {
          'Authorization': `Bearer ${user.token}`,
          'Content-Type': 'application/json'
        }
      });
      
      console.log('Fetched tasks response:', res.data);

      let tasksToSet = [];
      if (Array.isArray(res.data)) {
        tasksToSet = res.data;
      } else if (res.data.tasks && Array.isArray(res.data.tasks)) {
        tasksToSet = res.data.tasks;
      } else if (res.data.Items && Array.isArray(res.data.Items)) {
        tasksToSet = res.data.Items;
      }

      console.log('Setting tasks:', tasksToSet);
      setTasks(tasksToSet);
    } catch (err) {
      console.error("Error fetching tasks:", err);
      setError("Failed to fetch tasks. Please try again later.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  const createTask = async (e) => {
    e.preventDefault();
    if (!task.trim() || !user) return;

    setIsSubmitting(true);
    setError(null);
    try {
      const taskData = {
        userId: user.userId,
        email: user.email,
        task: task.trim(),
        completed: false,
        createdAt: Math.floor(Date.now() / 1000)
      };
      
      console.log('Creating task with data:', taskData);
      
      const response = await axios.post(`${API_URL}/tasks`, taskData, {
        headers: {
          'Authorization': `Bearer ${user.token}`,
          'Content-Type': 'application/json'
        }
      });

      console.log('Create task response:', response.data);

      // Create a new task object that matches the structure we get from GET /tasks
      const newTask = {
        userId: user.userId,
        taskId: response.data.taskId || response.data.id || Date.now().toString(),
        task: task.trim(),
        completed: false,
        createdAt: Math.floor(Date.now() / 1000)
      };

      console.log('Adding new task:', newTask);
      
      // Update the tasks state immediately
      setTasks(prevTasks => {
        const updatedTasks = Array.isArray(prevTasks) ? [...prevTasks, newTask] : [newTask];
        console.log('Updated tasks:', updatedTasks);
        return updatedTasks;
      });
      
      setTask('');
      setError(null);
    } catch (err) {
      console.error('Error creating task:', err);
      setError('Failed to create task. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const deleteTask = async (taskId) => {
    if (!user) return;

    try {
      const response = await axios.delete(`${API_URL}/tasks`, {
        headers: {
          Authorization: `Bearer ${user.token}`,
        },
        data: { userId: user.userId, taskId }
      });

      if (response.status !== 200) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      setTasks(tasks.filter(t => t.taskId !== taskId));
    } catch (err) {
      console.error('Error deleting task:', err);
      setError('Failed to delete task. Please try again.');
    }
  };

  const toggleComplete = async (taskId, isCompleted) => {
    if (!user) return;

    try {
      const taskToUpdate = tasks.find(t => t.taskId === taskId);
      if (!taskToUpdate) {
        console.error('Task not found:', taskId);
        return;
      }

      // Optimistically update the UI
      setTasks(currentTasks =>
        currentTasks.map(t =>
          t.taskId === taskId ? { ...t, completed: !isCompleted } : t
        )
      );

      const response = await axios.put(`${API_URL}/tasks`, {
        userId: user.userId,
        taskId,
        completed: !isCompleted,
        task: taskToUpdate.task,
        ttl: !isCompleted ? Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60) : null
      }, {
        headers: {
          Authorization: `Bearer ${user.token}`,
          'Content-Type': 'application/json'
        }
      });

      console.log('Toggle complete response:', response.data);

      if (response.status !== 200) {
        // Revert the optimistic update if the API call failed
        setTasks(currentTasks =>
          currentTasks.map(t =>
            t.taskId === taskId ? { ...t, completed: isCompleted } : t
          )
        );
        throw new Error(`Failed to update task: ${response.status}`);
      }
    } catch (err) {
      console.error('Error updating task:', err);
      setError('Failed to update task. Please try again.');
      
      // Revert the optimistic update if there was an error
      setTasks(currentTasks =>
        currentTasks.map(t =>
          t.taskId === taskId ? { ...t, completed: isCompleted } : t
        )
      );
    }
  };

  const handleLogout = async () => {
    try {
      await signOut();
      setUser(null);
      setTasks([]);
    } catch (err) {
      setError("Failed to log out. Please try again.");
      console.error("Logout error:", err);
    }
  };

  const handleAuthSuccess = async (userData) => {
    if (!userData || !userData.token) {
      console.error('Invalid user data received');
      return;
    }
    
    try {
      const currentUser = await getCurrentUser();
      console.log('Current user:', currentUser);
      
      setUser({
        userId: userData.userId,
        email: currentUser.signInDetails?.loginId || userData.email,
        token: userData.token
      });
    } catch (err) {
      console.error('Error getting current user:', err);
      setUser(userData);
    }
  };

  // Debug tasks state changes
  useEffect(() => {
    console.log('Current tasks state:', tasks);
  }, [tasks]);

  // Initial fetch of tasks
  useEffect(() => {
    if (user) {
      console.log('Initial fetch for user:', user.email);
      fetchTasks();
    }
  }, [user, fetchTasks]);

  if (loading) {
    return <div className="loading-spinner">Loading...</div>;
  }

  if (!user) {
    return <AuthForm onAuthSuccess={handleAuthSuccess} />;
  }

  return (
    <div className="App">
      <div className="user-info">
        <span>Welcome, {user.email || 'User'}</span>
        <button className="logout-button" onClick={handleLogout}>
          🔓 Log Out
        </button>
      </div>

      <h1>Task Manager ✅</h1>
      
      {error && (
        <div className="error-message">
          {error}
          {process.env.NODE_ENV === 'development' && user?.token && (
            <div style={{ fontSize: '0.8em', marginTop: '5px' }}>
              Token prefix: {typeof user.token === 'string' ? user.token.substring(0, 20) + '...' : 'Invalid token'}
            </div>
          )}
        </div>
      )}

      <div className="input-group">
        <input
          type="text"
          value={task}
          onChange={(e) => setTask(e.target.value)}
          placeholder="Enter task..."
          disabled={isSubmitting}
        />
        <button 
          onClick={createTask} 
          disabled={isSubmitting || !task.trim()}
        >
          {isSubmitting ? "Adding..." : "Add Task"}
        </button>
      </div>

      {loading ? (
        <div className="loading-spinner">Loading tasks...</div>
      ) : Array.isArray(tasks) ? (
        <ul>
          {tasks.map((taskItem) => {
            // Ensure taskItem is valid
            if (!taskItem || typeof taskItem !== 'object') {
              console.warn('Invalid task item:', taskItem);
              return null;
            }

            // Extract and validate task properties
            const taskId = taskItem.taskId?.toString() || taskItem.id?.toString();
            const taskText = typeof taskItem.task === 'string' ? taskItem.task : '';
            const isCompleted = Boolean(taskItem.completed);

            // Skip invalid tasks
            if (!taskId || !taskText) {
              console.warn('Missing required task properties:', taskItem);
              return null;
            }

            return (
              <li key={taskId} className={isCompleted ? "completed-task" : ""}>
                <input
                  type="checkbox"
                  checked={isCompleted}
                  onChange={() => toggleComplete(taskId, isCompleted)}
                />
                <span className={isCompleted ? "completed" : ""}>
                  {taskText}
                </span>
                <button
                  onClick={() => deleteTask(taskId)}
                  className="delete-button"
                  aria-label="Delete task"
                >
                  ❌
                </button>
              </li>
            );
          })}
          {tasks.length === 0 && (
            <p className="no-tasks">No tasks yet. Add your first task above! 🚀</p>
          )}
        </ul>
      ) : (
        <p className="no-tasks">No tasks yet. Add your first task above! 🚀</p>
      )}
    </div>
  );
}

export default App;
