const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;

export async function getComments(token, postId) {
  const requestOptions = {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };

  const response = await fetch(
    `${BACKEND_URL}/posts/${postId}/comments`,
    requestOptions
  );

  if (response.status !== 200) {
    throw new Error("Unable to fetch comments");
  }

  return response.json();
}

export async function createComment(token, postId, body) {
  const requestOptions = {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ body: body }),
  };

  const response = await fetch(
    `${BACKEND_URL}/posts/${postId}/comments`,
    requestOptions
  );

  if (response.status !== 201) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.message || "Unable to create comment");
  }

  return response.json();
}

export async function updateComment(token, postId, commentId, body) {
  const requestOptions = {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ body: body }),
  };

  const response = await fetch(
    `${BACKEND_URL}/posts/${postId}/comments/${commentId}`,
    requestOptions
  );

  if (response.status !== 200) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.message || "Unable to update comment");
  }

  return response.json();
}

export async function deleteComment(token, postId, commentId) {
  const requestOptions = {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };

  const response = await fetch(
    `${BACKEND_URL}/posts/${postId}/comments/${commentId}`,
    requestOptions
  );

  if (response.status !== 200) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.message || "Unable to delete comment");
  }

  return response.json();
}

export async function toggleCommentLike(token, postId, commentId) {
  const requestOptions = {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };

  const response = await fetch(
    `${BACKEND_URL}/posts/${postId}/comments/${commentId}/like`,
    requestOptions
  );

  if (response.status !== 200) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.message || "Unable to like comment");
  }

  return response.json();
}
