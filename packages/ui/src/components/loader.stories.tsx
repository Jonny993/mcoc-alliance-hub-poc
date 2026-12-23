import type { Meta, StoryObj } from "@storybook/react-vite";

import { Button } from "./button";
import { Loader, Skeleton, Spinner } from "./loader";
import { Logo, logoVariantLabels, logoVariants } from "./logo";

const meta = { title: "Brand and loaders" } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const LogoProposals: Story = {
  name: "Logo proposals (static and animated)",
  render: () => (
    <div className="text-fg grid grid-cols-5 gap-8">
      {logoVariants.map((variant) => (
        <div key={variant} className="flex flex-col items-center gap-4">
          <p className="text-caption text-fg-muted">{logoVariantLabels[variant]}</p>
          <Logo variant={variant} size={120} label={logoVariantLabels[variant]} />
          <Logo variant={variant} size={120} animated />
          <Logo variant={variant} size={32} />
        </div>
      ))}
    </div>
  ),
};

export const PageLoaders: Story = {
  render: () => (
    <div className="grid grid-cols-5 gap-8">
      {logoVariants.map((variant) => (
        <Loader key={variant} variant={variant} className="min-h-64" />
      ))}
    </div>
  ),
};

export const InlineLoaders: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-4">
        <Spinner />
        <Spinner size={32} />
        <Button loading variant="primary">
          Saving
        </Button>
        <Button loading>Saving</Button>
      </div>
      <div className="flex w-72 flex-col gap-2">
        <Skeleton className="h-6 w-1/2" />
        <Skeleton className="h-16" />
        <Skeleton className="h-16" />
      </div>
    </div>
  ),
};
