const express = require("express");
const router = express.Router();

const NewsController = require("../controllers/news");

router.get("/", NewsController.fetchNews);

module.exports = router;
