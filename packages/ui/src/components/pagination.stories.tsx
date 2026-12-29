import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import { Pagination } from "./pagination";

const meta = {
  title: "Navigation/Pagination",
  component: Pagination,
} satisfies Meta<typeof Pagination>;

export default meta;
type Story = StoryObj<typeof meta>;

function Demo() {
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(50);
  return (
    <Pagination
      page={page}
      pageCount={Math.ceil(340 / size)}
      total={340}
      pageSize={size}
      pageSizes={[25, 50, 100]}
      onPageChange={setPage}
      onPageSizeChange={(next) => {
        setSize(next);
        setPage(0);
      }}
    />
  );
}

export const Default: Story = {
  args: { page: 0, pageCount: 7, total: 340, pageSize: 50, onPageChange: () => undefined },
  render: () => <Demo />,
};
