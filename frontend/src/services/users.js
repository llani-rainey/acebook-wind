const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;

export async function searchUsers(token, query) {
	const requestOptions = {
		method: "GET",
		headers: {
			Authorization: `Bearer ${token}`,
		},
	};

	let response;
	try {
		response = await fetch(
			`${BACKEND_URL}/users/search?q=${encodeURIComponent(query)}`,
			requestOptions,
		);
	} catch {
		throw new Error("Something went wrong, please try again");
	}

	if (response.status !== 200) {
		throw new Error("Unable to search users, please try again");
	}

	const data = await response.json();
	return data;
}