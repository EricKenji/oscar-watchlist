import express from "express";
import axios from "axios";
import bodyParser from "body-parser";
import pg from "pg";
import dotenv from "dotenv";

dotenv.config();
const app = express();
const port = 3000;

const TMDB_BEARER = process.env.TMDB_BEARER;
const DB_PASSWORD = process.env.DB_PASSWORD;

// Connect to database
const db = new pg.Client({
  user: "postgres",
  host: "localhost",
  database: "capstone",
  password: DB_PASSWORD,
  port: 5432,
});
db.connect();

app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static("public"));

// Home page
app.get("/", (req, res) => {
  res.render("index.ejs", { movies: null, query: "" });
});

// search for a movie
app.post("/search", async (req, res) => {
  const query = req.body.query;
  try {
    const response = await axios.get(
      "https://api.themoviedb.org/3/search/movie",
      {
        params: { query },
        headers: {
          Authorization: `Bearer ${TMDB_BEARER}`,
        },
      },
    );

    res.render("index.ejs", { movies: response.data.results, query });
  } catch (error) {
    console.error(error.response);
    res.render("index.ejs", { movies: [], query });
  }
});

// movie details
app.get("/movie/:id", async (req, res) => {
  const { id } = req.params;
  try {
    const response = await axios.get(
      `https://api.themoviedb.org/3/movie/${id}`,
      {
        headers: {
          Authorization: `Bearer ${TMDB_BEARER}`,
        },
      },
    );
    console.log(response.data);
    res.render("movie.ejs", { movie: response.data });
  } catch (error) {
    console.error(error.response);
  }
});

// add movie to Oscar List
app.post("/oscarlist/add", async (req, res) => {
  const { movie_id, title, poster_path, release_date } = req.body;
  console.log(movie_id);
  try {
    await db.query(
      "INSERT INTO oscarlist (movie_id, title, poster_path, release_date) VALUES ($1, $2, $3, $4);",
      [movie_id, title, poster_path, release_date],
    );
    res.redirect("/oscarlist");
  } catch (error) {
    console.error(error);
  }
});

// view oscarlist
app.get("/oscarlist", async (req, res) => {
  const result = await db.query("SELECT * FROM oscarlist;");
  res.render("oscarlist.ejs", { movies: result.rows });
});

// delete movie from list
app.post("/oscarlist/delete", async (req, res) => {
  const { movie_id } = req.body;
  console.log(movie_id);
  try {
    await db.query("DELETE FROM oscarlist WHERE movie_id=$1;", [movie_id]);
    res.redirect("/oscarlist");
  } catch (error) {
    console.error(error);
  }
});

app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
