import type { Meta, StoryObj } from "@storybook/react-vite";
import { Ellipsis } from "lucide-react";

import { Badge } from "./badge";
import { Button } from "./button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./dropdown-menu";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "./sheet";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./table";
import { Toaster, toast } from "./toast";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip";

const meta = { title: "Overlays and data" } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const BottomSheet: Story = {
  render: () => (
    <Sheet>
      <SheetTrigger asChild>
        <Button>Open node panel</Button>
      </SheetTrigger>
      <SheetContent>
        <SheetTitle>Node 12</SheetTitle>
        <SheetDescription>Bottom sheet on phone, side panel from the tablet up.</SheetDescription>
        <p className="text-body text-fg">Defender, attacker and notes go here.</p>
      </SheetContent>
    </Sheet>
  ),
};

export const SidePanel: Story = {
  render: () => (
    <Sheet>
      <SheetTrigger asChild>
        <Button>Open filters</Button>
      </SheetTrigger>
      <SheetContent side="left">
        <SheetTitle>Filters</SheetTitle>
        <SheetDescription>Always a panel on the left edge.</SheetDescription>
      </SheetContent>
    </Sheet>
  ),
};

export const Toasts: Story = {
  render: () => (
    <>
      <Toaster />
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => toast("Roster saved")}>Default</Button>
        <Button onClick={() => toast.success("Invite sent")}>Success</Button>
        <Button onClick={() => toast.error("Could not save the roster")}>Error</Button>
      </div>
    </>
  ),
};

export const MembersTable: Story = {
  render: () => (
    <Table>
      <TableCaption>Alliance members</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>Member</TableHead>
          <TableHead>Role</TableHead>
          <TableHead>BG</TableHead>
          <TableHead className="text-right">Champions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell className="font-semibold">Xawhi</TableCell>
          <TableCell>
            <Badge tone="outline">Leader</Badge>
          </TableCell>
          <TableCell>BG1</TableCell>
          <TableCell className="text-right">79</TableCell>
        </TableRow>
        <TableRow aria-selected>
          <TableCell className="font-semibold">EasyAsdrubale</TableCell>
          <TableCell>
            <Badge tone="outline">Officer</Badge>
          </TableCell>
          <TableCell>BG1</TableCell>
          <TableCell className="text-right">51</TableCell>
        </TableRow>
        <TableRow>
          <TableCell className="font-semibold">Mumbleee</TableCell>
          <TableCell>
            <Badge>Member</Badge>
          </TableCell>
          <TableCell>BG2</TableCell>
          <TableCell className="text-right">64</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  ),
};

export const Tooltips: Story = {
  render: () => (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="ghost">Sig 200</Button>
        </TooltipTrigger>
        <TooltipContent>Signature ability level</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  ),
};

export const Menu: Story = {
  render: () => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="icon" aria-label="Member actions">
          <Ellipsis aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuLabel>Member</DropdownMenuLabel>
        <DropdownMenuItem>Edit roster</DropdownMenuItem>
        <DropdownMenuItem>Change battlegroup</DropdownMenuItem>
        <DropdownMenuCheckboxItem checked>Planner</DropdownMenuCheckboxItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem destructive>Remove from alliance</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  ),
};
