import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, test, expect, vi } from "vitest";

import SearchBar from "../../src/components/SearchBar";

describe("SearchBar", () => {
  test("calls onChange with what the user types", async () => {
    const onChange = vi.fn();
    render(<SearchBar value="" onChange={onChange} />);

    await userEvent.type(screen.getByPlaceholderText("Search posts"), "n");

    expect(onChange).toHaveBeenCalledWith("n");
  });
});