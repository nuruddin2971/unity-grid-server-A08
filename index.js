const express = require("express");
require("dotenv").config();
const { MongoClient, ObjectId } = require("mongodb");
const cors = require("cors");

const app = express();
app.use(
  cors({
    origin: "https://unity-grid-livid.vercel.app",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: false,
  }),
);
// app.use(
//   cors({
//     origin: ["https://unity-grid-livid.vercel.app"],
//     credentials: true,
//     methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
//     allowedHeaders: ["Content-Type", "Authorization"],
//   }),
// );
app.use(express.json());

const port = process.env.PORT;

const client = new MongoClient(process.env.MONGODB_URI);

// database connection function

// export async function connectToMongoDB() {
//   try {
//     await client.connect();
//     console.log("You successfully connected to MongoDB!");

//     return client;
//   } catch (err) {
//     console.error("MongoDB Connection Error:", err);
//     throw err;
//   }
// }

const db = client.db("unity-grid");
const eventCollection = db.collection("events");

// --------------------- jwt middleware ---------------------

// const verifyToken = async (req, res, next) => {
//   const authHeader = req.headers.authorization;

//   if (!authHeader) {
//     return res.status(401).send({ msg: "Unauthorized!" });
//   }

//   const token = authHeader.split(" ")[1];

//   if (!token) {
//     return res.status(401).send({ msg: "Unauthorized!" });
//   }

//   const JWKS = createRemoteJWKSet(
//     new URL(`${process.env.CLIENT_URL}/api/auth/jwks`),
//   );

//   try {
//     const { payload } = await jwtVerify(token, JWKS);

//     next();
//   } catch (error) {
//     return res.status(500).send({ msg: "Server Error!" });
//   }
// };

const verifyToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return res.status(401).send({ msg: "Unauthorized!" });
  }

  const token = authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).send({ msg: "Unauthorized!" });
  }

  try {
    // Dynamically import jose
    const { createRemoteJWKSet, jwtVerify } = await import("jose");

    const JWKS = createRemoteJWKSet(
      new URL(`${process.env.CLIENT_URL}/api/auth/jwks`),
    );

    const { payload } = await jwtVerify(token, JWKS);

    next();
  } catch (error) {
    console.error("JWT Verification Error:", error);
    return res.status(401).send({ msg: "Unauthorized!" });
  }
};
// -------------- All Routs --------------

app.get("/", (req, res) => {
  res.send("Hello World from PH..");
});

// Create event page er jonno data create kora and data server e send kora
app.post("/create-event", verifyToken, async (req, res) => {
  const data = req.body;
  const result = await eventCollection.insertOne(data);
  res.send(result);
});

// Create event page er data server theke show kora.
app.get("/events", async (req, res) => {
  try {
    const events = await eventCollection
      .find()
      .sort({ createdAt: -1 })
      .toArray();
    res.send(events);
  } catch (err) {
    res
      .status(500)
      .send({ message: "Failded to fetch events", error: err.message });
  }
});

// View Event button e click korle View Event Page e niye jabe. jekhane Event page tar details dekhabe
app.get("/events/:id", async (req, res) => {
  try {
    const event = await eventCollection.findOne({
      _id: new ObjectId(req.params.id),
    });
    if (!event) return res.status(404).send({ message: "Event not found" });
    res.send(event);
  } catch (err) {
    res
      .status(500)
      .send({ message: "Failed to fetch event", error: err.message });
  }
});

// Event e joined korar jonno data create kora and data server e send kora
app.post("/events/:id/join", async (req, res) => {
  try {
    const { email } = req.body;
    const eventId = req.params.id;

    if (!email) return res.status(400).send({ message: "Email is required" });

    const event = await eventCollection.findOne({ _id: new ObjectId(eventId) });
    if (!event) return res.status(404).send({ message: "Event not found" });

    if (event.creatorEmail === email) {
      return res
        .status(400)
        .send({ message: "You are the creator of this event" });
    }

    if (event.members && event.members.includes(email)) {
      return res
        .status(400)
        .send({ message: "You have already joined this event" });
    }

    const result = await eventCollection.updateOne(
      { _id: new ObjectId(eventId) },
      { $addToSet: { members: email } },
    );

    res.send({ success: true, message: "Joined successfully", result });
  } catch (err) {
    res.status(500).send({ message: "Failed to join", error: err.message });
  }
});

// Joined events er server
app.get("/joined-events/:email", async (req, res) => {
  try {
    const events = await eventCollection
      .find({ members: req.params.email })
      .sort({ eventDate: 1 })
      .toArray();
    res.send(events);
  } catch (err) {
    res
      .status(500)
      .send({ message: "Failed to fetch joined events", error: err.message });
  }
});

// Home page e data show korar jonno
app.get("/recent-events", async (req, res) => {
  try {
    const events = await eventCollection
      .find()
      .sort({ eventDate: 1 })
      .limit(6)
      .toArray();
    res.status(200).send(events);
  } catch (err) {
    res
      .status(500)
      .send({ message: "Failed to fetch recent events", error: err.message });
  }
});

// Nijer create kora event anar jonno
app.get("/my-events/:email", async (req, res) => {
  try {
    const events = await eventCollection
      .find({ creatorEmail: req.params.email })
      .sort({ createdAt: -1 })
      .toArray();
    res.send(events);
  } catch (err) {
    res
      .status(500)
      .send({ message: "Failed to fetch your events", error: err.message });
  }
});

// Nijer create kora event update korar jonno
app.put("/events/:id", verifyToken, async (req, res) => {
  console.log("from update request", req.headers.authorization);
  try {
    const result = await eventCollection.updateOne(
      { _id: new ObjectId(req.params.id) },
      { $set: req.body },
    );
    res.send(result);
  } catch (err) {
    res
      .status(500)
      .send({ message: "Failed to update event", error: err.message });
  }
});

// Nijer create kora event delete korar jonno
app.delete("/events/:id", async (req, res) => {
  try {
    const result = await eventCollection.deleteOne({
      _id: new ObjectId(req.params.id),
    });
    res.send(result);
  } catch (err) {
    res
      .status(500)
      .send({ message: "Failed to delete event", error: err.message });
  }
});

app.get("/test", (req, res) => {
  res.send("Test route working!");
});

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});
module.exports = app;
