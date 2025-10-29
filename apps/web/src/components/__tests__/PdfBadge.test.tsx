import { render, screen } from "@testing-library/react";
import React from "react";
import { PdfBadge } from "../PdfBadge";

describe("PdfBadge", () => {
  it("shows filename and human readable size", () => {
    render(<PdfBadge filename="notes.pdf" url="http://example.com" size={1024 * 1024} />);
    expect(screen.getByText(/notes.pdf/i)).toBeInTheDocument();
    expect(screen.getByText(/1.0 MB/i)).toBeInTheDocument();
  });
});
