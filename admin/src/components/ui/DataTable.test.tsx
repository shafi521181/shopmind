import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { DataTable } from "@/components/ui/DataTable";

type Row = { id: number; name: string; qty: number };

const rows: Row[] = [
  { id: 1, name: "Alpha", qty: 2 },
  { id: 2, name: "Beta", qty: 5 },
];

describe("DataTable", () => {
  it("filters and sorts rows", async () => {
    const user = userEvent.setup();
    render(
      <DataTable
        rows={rows}
        rowKey={(r) => r.id}
        columns={[
          {
            id: "name",
            header: "Name",
            sortable: true,
            filterable: true,
            sortValue: (r) => r.name,
            filterValue: (r) => r.name,
            cell: (r) => r.name,
          },
          {
            id: "qty",
            header: "Qty",
            sortable: true,
            sortValue: (r) => r.qty,
            cell: (r) => r.qty,
          },
        ]}
      />,
    );

    expect(screen.getByText("Alpha")).toBeInTheDocument();
    await user.type(screen.getByPlaceholderText("Filter"), "Beta");
    expect(screen.queryByText("Alpha")).not.toBeInTheDocument();
    expect(screen.getByText("Beta")).toBeInTheDocument();
  });
});
