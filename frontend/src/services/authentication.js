// docs: https://vite.dev/guide/env-and-mode.html
const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;

export async function login(identifier, password) {
  const payload = {
    identifier: identifier,
    password: password,
  };

  const requestOptions = {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  };

  let response;
  try {
    response = await fetch(`${BACKEND_URL}/tokens`, requestOptions);
  } catch {
    throw new Error("Something went wrong, please try again");
  }

  // docs: https://developer.mozilla.org/en-US/docs/Web/HTTP/Status/201
  if (response.status === 201) {
    let data = await response.json();
    return data.token;
  } else if (response.status === 400) {
    throw new Error("Please enter your email or username and password");
  } else if (response.status === 401) {
    throw new Error("Email, username or password is incorrect");
  } else {
    throw new Error("Something went wrong, please try again");
  }
}

export async function signup(email, password, username) {
  const payload = {
    email: email,
    password: password,
    username: username,
  };

  const requestOptions = {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  };

  let response;
  try {
    response = await fetch(`${BACKEND_URL}/users`, requestOptions);
  } catch {
    throw new Error("Something went wrong, please try again");
  }

  // docs: https://developer.mozilla.org/en-US/docs/Web/HTTP/Status/201
  if (response.status === 201) {
    return;
  }

  const data = await response.json().catch(() => ({}));
  throw new Error(data.message || "Something went wrong, please try again");
}
