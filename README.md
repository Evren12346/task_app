# Task Note App

A minimalistic task management app with a dark, modern aesthetic where you can create tasks, add descriptions, create subtasks, and check off completed tasks.

## Features

- Create main tasks
- Add descriptions to tasks
- Create nested subtasks within tasks
- Set due dates for tasks (with overdue highlighting)
- Check off tasks (with optional cascading to subtasks)
- Edit task titles and descriptions
- Delete tasks
- Data persists in browser's local storage

## How to Run

### As Desktop App (Recommended)
1. Double-click the `TaskNote.desktop` file on your desktop
2. Or run `./launch.sh` from the task_app directory

### As Web App
1. Run `python3 -m http.server 8000` in the task_app directory
2. Open http://localhost:8000 in your browser

## Requirements
- Node.js (for desktop version)
- Python 3 (for web version)

## Task Management
- **Add tasks**: Type in the input field and click "Add Task" or press Enter
- **Check off tasks**: Click the checkbox next to a task title
- **Edit title**: Double-click the task title to edit it
- **Add description**: Click the "Edit" button to add/modify a description
- **Set due date**: Click the "Due" button to set or change a due date
- **Add subtasks**: Click the "+" button to create nested tasks
- **Delete tasks**: Click the "Delete" button to remove a task

## Due Dates
- Due dates are displayed below the task title
- Overdue tasks are highlighted in red
- Click "Due" again to change or remove the due date
- Dates are saved and persist between sessions