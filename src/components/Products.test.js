import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import Products from "./Products";

describe("Products", () => {
  test.each([
    ["Agriculture Agent", "Optimize Fields with Agriculture Agent"],
    ["Software Services", "Modern software built with quality"],
  ])("%s product card is disabled", (category, title) => {
    render(
      <MemoryRouter initialEntries={["/products"]}>
        <Routes>
          <Route path="/products" element={<Products />} />
          <Route path="*" element={<div>Product destination</div>} />
        </Routes>
      </MemoryRouter>
    );

    const card = screen.getByText(category).closest(".service-card");
    expect(card).toHaveAttribute("aria-disabled", "true");
    expect(card).toHaveClass("service-card--disabled");

    fireEvent.click(card);
    fireEvent.click(card.querySelector(".discover-btn"));
    fireEvent.click(card.querySelector(".tooltip-btn"));

    expect(screen.queryByText("Product destination")).not.toBeInTheDocument();
    expect(card.querySelector(".discover-btn")).toBeDisabled();
    expect(card.querySelector(".tooltip-btn")).toBeDisabled();
    expect(screen.getByText(title)).toBeInTheDocument();
  });

  test("keeps enabled product cards navigable", () => {
    render(
      <MemoryRouter initialEntries={["/products"]}>
        <Routes>
          <Route path="/products" element={<Products />} />
          <Route path="*" element={<div>Product destination</div>} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.click(screen.getByText("Edu Agent").closest(".service-card"));

    expect(screen.getByText("Product destination")).toBeInTheDocument();
  });
});
