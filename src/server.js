import express from 'express';
import path from 'path';
import bodyparser from 'body-parser';
import pg from 'pg';
import fetch from "node-fetch";
import dotenv from "dotenv";
import { fileURLToPath } from "url";

const app = express();
const port = 3000;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Serve public folder
app.use(express.static(path.join(__dirname, "public")));

dotenv.config();

console.log("PG_USER:", process.env.PG_USER);
console.log("PG_DATABASE:", process.env.PG_DATABASE);
console.log("PG_PASSWORD type:", typeof process.env.PG_PASSWORD);
app.set("view engine", "ejs");
app.set("views", path.join(process.cwd(), "src", "views"));


app.use(bodyparser.urlencoded({ extended: true }));

const pool = new pg.Pool({
  host: process.env.PG_HOST,
  user: process.env.PG_USER,
  password: process.env.PG_PASSWORD,
  database: process.env.PG_DATABASE,
  port: process.env.PG_PORT ? Number(process.env.PG_PORT) : 5432,
  max: 10,
  idleTimeoutMillis: 30000
});

export const query = (text, params) => pool.query(text, params);

app.get("/", async (req, res) => {
  const result = await pool.query("SELECT * FROM books ORDER BY finished_at DESC");
  res.render("index", { books: result.rows });
});
// Show "Add Book" form
// Show Add Book form
app.get("/add", (req, res) => {
  res.render("add"); // views/add.ejs
});


// Show edit form
app.get("/edit/:id", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM books WHERE id = $1", [req.params.id]);
    const book = result.rows[0];

    if (!book) {
      return res.status(404).send("Book not found");
    }

    res.render("edit", { book });
  } catch (err) {
    console.error(err);
    res.status(500).send("Error loading book");
  }
});

// About page
app.get("/about", (req, res) => {
  res.render("about");
});

// Handle Add Book form submission
app.post("/add", async (req, res) => {
  const { title, author, isbn, rating, notes, image_url, status, started_at, finished_at, tags } = req.body;

  let cover_url = image_url?.trim() || null;

  // if no image but ISBN given
  if (!cover_url && isbn) {
    cover_url = `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg`;
  }

  // if no image and only title
  if (!cover_url && title) {
    try {
      const response = await fetch(
        `https://openlibrary.org/search.json?title=${encodeURIComponent(title)}&limit=1`
      );
      const data = await response.json();
      if (data.docs && data.docs[0] && data.docs[0].cover_i) {
        cover_url = `https://covers.openlibrary.org/b/id/${data.docs[0].cover_i}-L.jpg`;
      }
    } catch (err) {
      console.error("Error fetching cover:", err);
    }
  }

  try {
    await pool.query(
      `INSERT INTO books 
       (title, author, isbn, rating, notes, status, started_at, finished_at, tags, cover_url) 
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [
        title,
        author,
        isbn || null,
        rating || null,
        notes || null,
        status || "planned",   // default if not provided
        started_at || null,
        finished_at || null,
        tags ? tags.split(",") : null,
        cover_url,
      ]
    );

    res.redirect("/");
  } catch (err) {
    console.error("DB insert error:", err);
    res.status(500).send("Error saving book");
  }
});
// Handle edit form submission
app.post("/edit/:id", async (req, res) => {
  const { title, author, isbn, rating, status, started_at, finished_at, notes, tags, image_url } = req.body;

  try {
    await pool.query(
      `UPDATE books 
       SET title=$1, author=$2, isbn=$3, rating=$4, status=$5, started_at=$6, finished_at=$7, notes=$8, tags=$9, cover_url=$10, updated_at=NOW()
       WHERE id=$11`,
      [
        title,
        author,
        isbn || null,
        rating || null,
        status,
        started_at || null,
        finished_at || null,
        notes,
        tags ? tags.split(",").map(t => t.trim()) : [],
        image_url || null,
        req.params.id
      ]
    );
    res.redirect("/");
  } catch (err) {
    console.error(err);
    res.status(500).send("Error updating book");
  }
});



app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});