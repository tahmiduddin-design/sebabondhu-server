const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 5000;

const allowedOrigins = [
  'http://localhost:3000',
  'https://sebabondhu-client-bgr7.vercel.app',
];

app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);
app.use(express.json());

const uri = process.env.MONGODB_URI;
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

const db = client.db('sebaBondhuDB');
const eventsCollection = db.collection('events');
const joinedCollection = db.collection('joinedEvents');

const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(401).send({ message: 'Unauthorized access' });
  }
  const token = authHeader.split(' ')[1];
  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).send({ message: 'Forbidden access' });
    }
    req.user = decoded;
    next();
  });
};

app.get('/', (req, res) => {
  res.send('SebaBondhu Server is running');
});

app.post('/jwt', (req, res) => {
  const user = req.body;
  if (!user || !user.email) {
    return res.status(400).send({ message: 'Email is required' });
  }
  const token = jwt.sign(user, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.send({ token });
});

app.get('/events/recent', async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const result = await eventsCollection
      .find({ eventDate: { $gte: today } })
      .sort({ eventDate: 1 })
      .limit(6)
      .toArray();
    res.send(result);
  } catch (err) {
    res.status(500).send({ message: 'Failed to load recent events' });
  }
});

app.get('/events', async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const result = await eventsCollection
      .find({ eventDate: { $gte: today } })
      .sort({ eventDate: 1 })
      .toArray();
    res.send(result);
  } catch (err) {
    res.status(500).send({ message: 'Failed to load events' });
  }
});

app.get('/events/:id', async (req, res) => {
  try {
    const id = req.params.id;
    if (!ObjectId.isValid(id)) {
      return res.status(400).send({ message: 'Invalid event ID' });
    }
    const result = await eventsCollection.findOne({ _id: new ObjectId(id) });
    if (!result) {
      return res.status(404).send({ message: 'Event not found' });
    }
    res.send(result);
  } catch (err) {
    res.status(500).send({ message: 'Failed to load event' });
  }
});

app.post('/events', verifyToken, async (req, res) => {
  try {
    const event = req.body;
    const today = new Date().toISOString().split('T')[0];
    if (!event.eventDate || event.eventDate <= today) {
      return res.status(400).send({ message: 'Event date must be in the future' });
    }
    const result = await eventsCollection.insertOne(event);
    res.send(result);
  } catch (err) {
    res.status(500).send({ message: 'Failed to create event' });
  }
});

app.get('/my-events', verifyToken, async (req, res) => {
  try {
    const email = req.query.email;
    if (req.user.email !== email) {
      return res.status(403).send({ message: 'Forbidden' });
    }
    const result = await eventsCollection.find({ creatorEmail: email }).toArray();
    res.send(result);
  } catch (err) {
    res.status(500).send({ message: 'Failed to load user events' });
  }
});

app.put('/events/:id', verifyToken, async (req, res) => {
  try {
    const id = req.params.id;
    if (!ObjectId.isValid(id)) {
      return res.status(400).send({ message: 'Invalid event ID' });
    }
    const updatedData = req.body;
    const existing = await eventsCollection.findOne({ _id: new ObjectId(id) });
    if (!existing) {
      return res.status(404).send({ message: 'Event not found' });
    }
    if (existing.creatorEmail !== req.user.email) {
      return res.status(403).send({ message: 'Forbidden' });
    }
    const filter = { _id: new ObjectId(id) };
    const updateDoc = {
      $set: {
        title: updatedData.title,
        description: updatedData.description,
        eventType: updatedData.eventType,
        thumbnail: updatedData.thumbnail,
        location: updatedData.location,
        eventDate: updatedData.eventDate,
      },
    };
    const result = await eventsCollection.updateOne(filter, updateDoc);
    res.send(result);
  } catch (err) {
    res.status(500).send({ message: 'Failed to update event' });
  }
});

app.delete('/events/:id', verifyToken, async (req, res) => {
  try {
    const id = req.params.id;
    if (!ObjectId.isValid(id)) {
      return res.status(400).send({ message: 'Invalid event ID' });
    }
    const existing = await eventsCollection.findOne({ _id: new ObjectId(id) });
    if (!existing) {
      return res.status(404).send({ message: 'Event not found' });
    }
    if (existing.creatorEmail !== req.user.email) {
      return res.status(403).send({ message: 'Forbidden' });
    }
    const result = await eventsCollection.deleteOne({ _id: new ObjectId(id) });
    res.send(result);
  } catch (err) {
    res.status(500).send({ message: 'Failed to delete event' });
  }
});

app.post('/joined-events', verifyToken, async (req, res) => {
  try {
    const joinData = req.body;
    const alreadyJoined = await joinedCollection.findOne({
      eventId: joinData.eventId,
      userEmail: joinData.userEmail,
    });
    if (alreadyJoined) {
      return res.status(400).send({ message: 'Already joined this event' });
    }
    const result = await joinedCollection.insertOne(joinData);
    res.send(result);
  } catch (err) {
    res.status(500).send({ message: 'Failed to join event' });
  }
});

app.get('/joined-events', verifyToken, async (req, res) => {
  try {
    const email = req.query.email;
    if (req.user.email !== email) {
      return res.status(403).send({ message: 'Forbidden' });
    }
    const result = await joinedCollection
      .find({ userEmail: email })
      .sort({ eventDate: 1 })
      .toArray();
    res.send(result);
  } catch (err) {
    res.status(500).send({ message: 'Failed to load joined events' });
  }
});

if (!process.env.VERCEL) {
  app.listen(port, () => {
    console.log(`Server running on port ${port}`);
  });
}

module.exports = app;