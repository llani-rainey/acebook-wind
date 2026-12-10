// docs: https://vite.dev/guide/env-and-mode.html
const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;

// Every /friends endpoint should return a refreshed token alongside its data
// because the tokens issued by api/lib/token.js expire after only 10 minutes
// the callers should pass the token to login() from the auth context

export async function getFriends(token) {
  const requestOptions = {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };

  const response = await fetch(`${BACKEND_URL}/friends`, requestOptions);

  if (response.status !== 200) {
    throw new Error("Unable to fetch friends");
  }

  const data = await response.json();
  return data;
}

export async function addFriend(token, userId) {
  const requestOptions = {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };

  const response = await fetch(`${BACKEND_URL}/friends/${userId}`, requestOptions);

  if (response.status !== 201) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.message || "Unable to add friend");
  }

  const data = await response.json();
  return data;
}

export async function removeFriend(token, userId) {
  const requestOptions = {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };

  const response = await fetch(`${BACKEND_URL}/friends/${userId}`, requestOptions);

  if (response.status !== 200) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.message || "Unable to remove friend");
  }

  const data = await response.json();
  return data;
}
