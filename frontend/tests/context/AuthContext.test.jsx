import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, test } from "vitest";

import { AuthProvider, useAuth } from "../../src/context/AuthContext";

// Build a token shaped like a real JWT: header.payload.signature
function createFakeToken(payload) {
	const encode = (object) => btoa(JSON.stringify(object));
	return `${encode({ alg: "HS256", typ: "JWT" })}.${encode(payload)}.signature`;
}

// Test component that just shows what the context provides
function UserIdDisplay() {
	const { userId } = useAuth();
	return <p data-testid="user-id">{userId ?? "none"}</p>;
}

describe("AuthProvider", () => {
	beforeEach(() => {
		localStorage.clear();
	});

	test("exposes the user id from the token's sub claim", () => {
		localStorage.setItem("token", createFakeToken({ sub: "user-123" }));

		render(
			<AuthProvider>
				<UserIdDisplay />
			</AuthProvider>,
		);

		expect(screen.getByTestId("user-id").textContent).toBe("user-123");
	});

	test("exposes no user id when the token is malformed", () => {
		localStorage.setItem("token", "testToken");

		render(
			<AuthProvider>
				<UserIdDisplay />
			</AuthProvider>,
		);

		expect(screen.getByTestId("user-id").textContent).toBe("none");
	});
});
