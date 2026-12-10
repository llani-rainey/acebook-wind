import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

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

function LoginStatusDisplay() {
	const { isLoggedIn } = useAuth();
	return <p data-testid="status">{isLoggedIn ? "logged in" : "logged out"}</p>;
}

const nowInSecs = () => Math.floor(Date.now() / 1000);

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

	describe("token expiry", () => {
		afterEach(() => {
			vi.useRealTimers();
		});

		test("treats a user with an unexpired token as logged in", () => {
			const token = createFakeToken({ sub: "user-123", exp: nowInSecs() + 600 });
			localStorage.setItem("token", token);

			render(
				<AuthProvider>
					<LoginStatusDisplay />
				</AuthProvider>,
			);

			expect(screen.getByTestId("status").textContent).toBe("logged in");
			expect(localStorage.getItem("token")).toBe(token);
		});

		test("treats a user with an expired token as logged out and clears it", () => {
			localStorage.setItem(
				"token",
				createFakeToken({ sub: "user-123", exp: nowInSecs() - 1 }),
			);

			render(
				<AuthProvider>
					<LoginStatusDisplay />
					<UserIdDisplay />
				</AuthProvider>,
			);

			expect(screen.getByTestId("status").textContent).toBe("logged out");
			expect(screen.getByTestId("user-id").textContent).toBe("none");
			expect(localStorage.getItem("token")).toBeNull();
		});

		test("logs the user out automatically when the token expires", () => {
			vi.useFakeTimers();
			localStorage.setItem(
				"token",
				createFakeToken({ sub: "user-123", exp: nowInSecs() + 600 }),
			);

			render(
				<AuthProvider>
					<LoginStatusDisplay />
				</AuthProvider>,
			);

			expect(screen.getByTestId("status").textContent).toBe("logged in");

			act(() => {
				vi.advanceTimersByTime(600 * 1000);
			});

			expect(screen.getByTestId("status").textContent).toBe("logged out");
			expect(localStorage.getItem("token")).toBeNull();
		});

		test("a refreshed token pushes back the automatic logout", () => {
			vi.useFakeTimers();
			localStorage.setItem(
				"token",
				createFakeToken({ sub: "user-123", exp: nowInSecs() + 600 }),
			);

			let login;
			function LoginGrabber() {
				login = useAuth().login;
				return null;
			}

			render(
				<AuthProvider>
					<LoginGrabber />
					<LoginStatusDisplay />
				</AuthProvider>,
			);

			act(() => {
				vi.advanceTimersByTime(300 * 1000);
			});
			act(() => {
				login(createFakeToken({ sub: "user-123", exp: nowInSecs() + 600 }));
			});
			act(() => {
				vi.advanceTimersByTime(400 * 1000);
			});

			// Past the first token's expiry, but not the refreshed one's
			expect(screen.getByTestId("status").textContent).toBe("logged in");

			act(() => {
				vi.advanceTimersByTime(200 * 1000);
			});

			expect(screen.getByTestId("status").textContent).toBe("logged out");
		});
	});
});
