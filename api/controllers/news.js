const apiKey = process.env.NEWS_API_SECRET;

const query = `
  (wind OR gust OR "gale force" OR "ceiling fan" OR "desk fan" OR "electric fan") 
  NOT ("wind down" OR "second wind" OR "for sale" OR "amazon" OR "amazon.com")
`;

const fetchNews = async (req, res) => {
  try {
    const result = await fetch(
      `https://newsapi.org/v2/everything?q=${query}&searchIn=title&sortBy=publishedAt&language=en&excludeDomains=slickdeals.net&apiKey=${apiKey}`,
    );
    if (!result.ok) {
      return res.status(502).send();
    }
    const data = await result.json();
    res.status(200).send(data.articles);
  } catch (error) {
    res.status(502).send();
  }
};

module.exports = { fetchNews };
