const BASE_URL = 'https://613scn2pm2.execute-api.us-west-2.amazonaws.com/prod';

export async function createTask(task) {
  await fetch(`${BASE_URL}/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(task),
  });
}

export async function getTasks(userId) {
  const res = await fetch(`${BASE_URL}/tasks?userId=${userId}`);
  return res.json();
}

export async function updateTask(task) {
  await fetch(`${BASE_URL}/tasks/${task.taskId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(task),
  });
}

export async function deleteTask(task) {
  await fetch(`${BASE_URL}/tasks/${task.taskId}?userId=${task.userId}`, {
    method: 'DELETE',
  });
}
