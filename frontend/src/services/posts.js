// docs: https://vite.dev/guide/env-and-mode.html
const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;

export async function getPosts(token) {
	const requestOptions = {
		method: "GET",
		headers: {
			Authorization: `Bearer ${token}`,
		},
	};

	const response = await fetch(`${BACKEND_URL}/posts`, requestOptions);

	if (response.status !== 200) {
		throw new Error("Unable to fetch posts");
	}

	const data = await response.json();
	return data;
}

export async function createPost(token, message, image) {
	const formData = new FormData();
	formData.append("message", message);
	if (image) {
		formData.append("image", image);
	}

	const requestOptions = {
		method: "POST",
		headers: {
			Authorization: `Bearer ${token}`,
		},
		body: formData,
	};

	let response;
	try {
		response = await fetch(`${BACKEND_URL}/posts`, requestOptions);
	} catch {
		throw new Error("Something went wrong, please try again");
	}

	if (response.status !== 201) {
		const data = await response.json().catch(() => ({}));
		throw new Error(data.message || "Unable to create post, please try again");
	}

	const data = await response.json();
	return data;
}

export async function toggleLike(token, postId) {
	const requestOptions = {
		method: "PATCH",
		headers: {
			Authorization: `Bearer ${token}`,
		},
	};

	const response = await fetch(
		`${BACKEND_URL}/posts/${postId}/like`,
		requestOptions,
	);

	if (response.status !== 200) {
		throw new Error("Unable to like post");
	}

	const data = await response.json();

	return data;
}

export async function deletePost(token, postId) {
	const requestOptions = {
		method: "DELETE",
		headers: {
			Authorization: `Bearer ${token}`,
		},
	};

	let response;
	try {
		response = await fetch(`${BACKEND_URL}/posts/${postId}`, requestOptions);
	} catch {
		// fetch itself failed (server down, no internet), so there's no reply at all
		throw new Error("Something went wrong, please try again");
	}

	if (response.status !== 200) {
		// use the backend's message if the reply has one, otherwise the fallback
		const data = await response.json().catch(() => ({}));
		throw new Error(data.message || "Unable to delete post, please try again");
	}

	const data = await response.json();
	return data;
}
