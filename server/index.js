require('dotenv').config();
const express = require('express')
const { v4: uuidv4 } = require('uuid');
const path = require('path')
const fs = require('fs').promises

const loggers = require('./logger')
const errorHandler = require('./errorHandler')
const validateTask = require('./validateTask')

const app = express()
const port = process.env.PORT || 3000
const DATA_PATH = path.join(__dirname, 'tasks.json');

//Middleware
app.use(require('cors')())
app.use(express.json());
app.use(loggers)
app.use(errorHandler)

app.listen(port, () => {
  console.log(`Server is listening at http://localhost:${port}`)
})

/* HELPER FUNCS */ 

function readTasks() {
  return fs.readFile(DATA_PATH, 'utf-8')
    .then(data => {
      try {
        return JSON.parse(data);
      } catch {
        return [];
      }
    });
}

function writeTasks(tasks) {
  return fs.writeFile(DATA_PATH, JSON.stringify(tasks, null, 2));
}

function findTaskById(id) {
  return readTasks().then(tasks => {
    const task = tasks.find(t => t.id === id);
    if (!task) throw { status: 404, message: 'Task not found' };
    return task;
  });
}

/* CRUD operations */ 

app.get('/tasks', (req, res, next) => {
  readTasks()
    .then(tasks => res.json(tasks))
    .catch(next);
});

app.get('/tasks/:id', (req, res, next) => {
  findTaskById(req.params.id)
    .then(task => res.json(task))
    .catch(err => {
      if (err.status === 404) res.status(404).json({ error: err.message });
      else next(err);
    });
});

app.post('/tasks', validateTask, (req, res, next) => {
  readTasks()
    .then(tasks => {
      const { title, description, status } = req.body;
      const newTask = {
        id: uuidv4(),
        title: title.trim(),
        description: description ? description.trim() : '',
        status,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      tasks.push(newTask);
      return writeTasks(tasks).then(() => res.status(201).json(newTask));
    })
    .catch(next);
});

app.put('/tasks/:id', validateTask, (req, res, next) => {
  readTasks()
    .then(tasks => {
      const task = tasks.find(t => t.id === req.params.id);
      if (!task) return res.status(404).json({ error: 'Task not found' });

      const { title, description, status } = req.body;
      task.title = title.trim();
      task.description = description ? description.trim() : '';
      task.status = status;
      task.updatedAt = new Date().toISOString();

      return writeTasks(tasks).then(() => res.json(task));
    })
    .catch(next);
});


app.delete('/tasks/:id', (req, res, next) => {
  readTasks()
    .then(tasks => {
      const filtered = tasks.filter(t => t.id !== req.params.id);
      if (filtered.length === tasks.length) {
        return res.status(404).json({ error: 'Task not found' });
      }
      return writeTasks(filtered).then(() => res.json({ message: 'Task deleted successfully' }));
    })
    .catch(next);
});



//chaecks if task was found and deleted: if the kengh after deleting is the same -> there was no tasks found to delete