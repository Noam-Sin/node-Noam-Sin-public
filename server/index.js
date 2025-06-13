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

app.get('/tasks', (req, res, next) => {
  fs.readFile(DATA_PATH, 'utf-8')
    .then(data => {
      const tasks = JSON.parse(data);
      res.json(tasks);
    })
    .catch(err => { next(err) })
});


app.post('/tasks', validateTask, (req, res, next) => {
  fs.readFile(DATA_PATH, 'utf-8')
    .then(data => {
      let tasks = [];
      try {
        tasks = JSON.parse(data);
      } catch (e) {
        tasks = [];
      }

      const { title, description, status } = req.body;
      const newTask = {
        id: uuidv4(),
        title: title.trim(),
        description: description ? description.trim() : '',
        status,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      tasks.push(newTask);

      return fs.writeFile(DATA_PATH, JSON.stringify(tasks, null, 2))
        .then(() => {
          res.status(201).json(newTask);
        });
    })
    .catch(err => {
      next(err);
    });
});

app.put('/tasks/:id', validateTask, (req, res, next) => {
  fs.readFile(DATA_PATH, 'utf-8')
    .then(data => {
      let tasks = [];
      try {
        tasks = JSON.parse(data);
      } catch (e) {
        return res.status(500).json({ error: 'Failed to read task data.' });
      }

      const task = tasks.find(t => t.id === req.params.id);
      if (!task) {
        return res.status(404).json({ error: 'Task not found.' });
      }

      // update task
      const { title, description, status } = req.body;
      task.title = title.trim();
      task.description = description ? description.trim() : '';
      task.status = status;
      task.updatedAt = new Date().toISOString();

      return fs.writeFile(DATA_PATH, JSON.stringify(tasks, null, 2))
        .then(() => {
          res.json(task);
        });
    })
    .catch(err => {
      next(err);
    });
});

app.delete('/tasks/:id', (req, res, next) => {
  fs.readFile(DATA_PATH, 'utf-8')
    .then(data => {
      let tasks = [];
      try {
        tasks = JSON.parse(data);
      } catch (e) {
        return res.status(500).json({ error: 'Failed to read task data.' });
      }
      const task = tasks.find(t => t.id === req.params.id);
      if (!task) {
        return res.status(404).json({ error: 'Task not found.' });
      }

      //deleting task
      const ogLength = tasks.length;
      tasks = tasks.filter(t => t.id !== req.params.id); //trying to delete tasks

      //chaecks if task was found and deleted: if the kengh after deleting is the same -> there was no tasks found to delete
      if (tasks.length === ogLength){
        return res.status(404).json({error: 'Task not found'})
      }
      return fs.writeFile(DATA_PATH,JSON.stringify(tasks,null,2))
      .then(() => {
        res.json({ message: 'Task deleted successfully.'})
      });
    })
    .catch(err => {
      next(err);
    });
});