import type { Meta, StoryObj } from "@storybook/react-vite";

import tokens from "../tokens/tokens.json" with { type: "json" };

/** Live views of the tokens: they follow the theme picked in the toolbar. */
const meta = {
  title: "Foundations",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 p-4">
      <h2 className="heading text-section-label text-fg">{title}</h2>
      {children}
    </section>
  );
}

export const Colors: Story = {
  render: () => (
    <Section title="Colours">
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-3">
        {tokens.color.tokens.map((token) => (
          <li
            key={token.name}
            className="rounded-card border-line bg-surface overflow-hidden border"
          >
            <div
              className="border-line h-16 border-b"
              style={{ background: `var(--${token.name})` }}
            />
            <div className="flex flex-col gap-1 p-3">
              <code className="text-small text-fg font-semibold">{token.name}</code>
              <span className="text-caption text-fg-muted">{token.usage}</span>
            </div>
          </li>
        ))}
      </ul>
    </Section>
  ),
};

export const Typography: Story = {
  render: () => (
    <Section title="Typography">
      {tokens.type.groups.map((group) => (
        <div key={group.name} className="flex flex-col gap-3">
          <span className="text-overline text-fg-muted uppercase">{group.name}</span>
          {group.styles.map((style) => (
            <div key={style.name} className="border-line flex flex-col gap-1 border-b pb-3">
              <span
                className={group.family === "display" ? "heading text-fg" : "text-fg"}
                style={{
                  fontSize: style.fontSize,
                  lineHeight: style.lineHeight,
                  fontWeight: style.fontWeight,
                }}
              >
                {style.sample}
              </span>
              <code className="text-caption text-fg-muted">
                text-{style.name} · {style.fontSize}/{style.lineHeight} · {style.fontWeight}
              </code>
            </div>
          ))}
        </div>
      ))}
    </Section>
  ),
};

export const SpacingAndRadius: Story = {
  name: "Spacing and radius",
  render: () => (
    <Section title="Spacing and radius">
      <div className="flex flex-col gap-2">
        {tokens.spacing.tokens.map((token) => (
          <div key={token.name} className="flex items-center gap-3">
            <code className="text-caption text-fg-muted w-24">{token.name}</code>
            <div className="rounded-pill bg-accent h-3" style={{ width: token.value }} />
            <span className="text-caption text-fg">{token.value}</span>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-4">
        {tokens.radius.tokens.map((token) => (
          <div key={token.name} className="flex flex-col items-center gap-2">
            <div
              className="border-line bg-surface-2 size-16 border"
              style={{ borderRadius: token.value }}
            />
            <code className="text-caption text-fg-muted">{token.name}</code>
          </div>
        ))}
      </div>
    </Section>
  ),
};
