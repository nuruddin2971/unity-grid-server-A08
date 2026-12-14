import express from "express";
import "dotenv/config";
import { MongoClient } from "mongodb";
import cors from "cors";

const app = express();
app.use(cors());
app.use(express.json());

const port = 8000;

const client = new MongoClient(process.env.MONGODB_URI);
let groupCollection;

// database connection function

export async function connectToMongoDB() {
  try {
    if (!groupCollection) {
      await client.connect();
      console.log("You successfully connected to MongoDB!");
      const db = client.db("unity-grid");
      groupCollection = db.collection("groups");
    }
    return groupCollection;
  } catch (err) {
    console.error("MongoDB Connection Error:", err);
    throw err;
  }
}

const mongoClient = await connectToMongoDB();


app.get("/", (req, res) => {
  res.send("Hello World from PH..");
});

// Create event page er jonno data create kora and data server e send kora
app.post("/create-event", async (req, res) => {
  const data = req.body;
  const result = await groupCollection.insertOne(data);
  res.send(result);
});

// Create event page er jonno data read kora and data server theke show kora.
app.get("/create-event", async (req, res) => {
  try {
    const groups = await groupCollection
      .find()
      .sort({ createdAt: -1 })
      .toArray();
    res.send(groups);
  } catch (err) {
    res
      .status(500)
      .send({ message: "Failded to fetch groups", error: err.message });
  }
});

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});
