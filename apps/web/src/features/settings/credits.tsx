/** Where the game data comes from and who owns it: one quiet line, shown at the end of Settings. */
export function Credits() {
  return (
    <p className="text-caption text-fg-muted">
      Champion data and notes from the{" "}
      <a
        href="https://marvel-contestofchampions.fandom.com"
        className="underline"
        target="_blank"
        rel="noopener noreferrer"
      >
        Marvel Contest of Champions Wiki
      </a>{" "}
      (CC BY-SA). Portraits and game images © Kabam and Marvel. Not affiliated with Kabam or Marvel.
    </p>
  );
}
