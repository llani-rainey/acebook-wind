import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, test, expect, vi } from "vitest";

import SortOptions from "../../src/components/SortOptions";

describe("SortOptions", () => {
	test("calls onChange with the option the user picks", async () => {
		const onChange = vi.fn();
		render(<SortOptions value="newest" onChange={onChange} />);

		await userEvent.selectOptions(screen.getByRole("combobox"), "oldest");

		expect(onChange).toHaveBeenCalledWith("oldest");
	});
});