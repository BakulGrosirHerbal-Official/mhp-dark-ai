require('dotenv').config();
const express = require('express');
const session = require('express-session');
const app = express();
app.use(express.json());
app.use(session({
  secret: 'test',
  resave: false,
  saveUninitialized: false
}));

app.post('/test-set', (req, res) => {
  req.session.tempData = { password: req.body.password };
  req.session.save(err => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ success: true, id: req.session.id });
  });
});

app.post('/test-get', (req, res) => {
  res.json({ data: req.session.tempData, id: req.session.id });
});

app.listen(3001, () => console.log('Test server on 3001'));
