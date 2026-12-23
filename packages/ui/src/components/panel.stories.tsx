import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import { Button } from "./button";
import { ChampionSearch } from "./champion-search";
import { ConfirmDialog } from "./confirm-dialog";
import { matchesName } from "./champion-picker";
import { Panel, PanelBody, PanelFooter, PanelHeader } from "./panel";

const meta = { title: "Working panel" } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const champions = [
  { name: "Abomination", championClass: "science" as const, note: "Duplicate: already on node 12" },
  { name: "Absorbing Man", championClass: "mystic" as const, note: undefined },
  { name: "Hercules", championClass: "cosmic" as const, note: undefined },
  { name: "Nimrod", championClass: "tech" as const, note: undefined },
].map((champion) => ({ ...champion, portraitUrl: "", imageUrl: null }));

function Demo() {
  const [open, setOpen] = useState(true);
  const [asking, setAsking] = useState(false);
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string>();
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open node panel</Button>
      {open && (
        <Panel onClose={() => (picked ? setAsking(true) : setOpen(false))}>
          <PanelHeader title="BG1 · Node 12" aside="3/50" />
          <PanelBody>
            <ChampionSearch
              label="Search champion"
              placeholder="Search champion"
              listLabel="Champions"
              autoFocus
              query={query}
              onQueryChange={setQuery}
              results={champions.filter((c) => matchesName(c.name, query))}
              resultKey={(c) => c.name}
              row={(champion) => ({
                champion,
                danger: champion.note !== undefined,
                note: champion.note && (
                  <span className="text-danger text-caption block">{champion.note}</span>
                ),
                detail: "7★ R5",
                subdetail: "3 players",
              })}
              onPick={(champion) => setPicked(champion.name)}
              empty={`No champion matches “${query}”.`}
              idle={<p className="text-small text-fg-muted">Selected: {picked ?? "nobody"}</p>}
            />
          </PanelBody>
          <PanelFooter>
            <Button variant="primary" className="flex-1" disabled={!picked}>
              Save node
            </Button>
          </PanelFooter>
        </Panel>
      )}
      <ConfirmDialog
        open={asking}
        onOpenChange={setAsking}
        title="Discard your changes?"
        description="What you changed on this node has not been saved."
        confirmLabel="Discard"
        cancelLabel="Keep editing"
        onConfirm={() => {
          setPicked(undefined);
          setOpen(false);
        }}
      />
    </>
  );
}

export const NodePanel: Story = { render: () => <Demo /> };
