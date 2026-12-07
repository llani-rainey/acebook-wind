const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;

export async function getNews(token) {
  const requestOptions = {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };

  const response = await fetch(`${BACKEND_URL}/news`, requestOptions);

  if (response.status !== 200) {
    throw new Error("Unable to fetch news");
  }

  const data = await response.json();
  return data;
}
