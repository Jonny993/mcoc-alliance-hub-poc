/** Groups a champion's wiki tags and abilities into the sections of the detail view. */
export interface ChampionSections {
  alignment: string[];
  size: string | undefined;
  playstyle: string[];
  tags: string[];
  abilities: string[];
  immunities: string[];
  resistances: string[];
}

const PLAYSTYLE = /^(Offensive|Defensive|Control):\s*/;

export function championSections(tags: string[], abilities: string[]): ChampionSections {
  const size = tags.find((tag) => tag.startsWith("Size: "));
  return {
    alignment: tags.filter((tag) => tag === "Hero" || tag === "Villain"),
    size: size?.replace("Size: ", ""),
    playstyle: tags.filter((tag) => PLAYSTYLE.test(tag)),
    tags: tags.filter(
      (tag) => tag !== "Hero" && tag !== "Villain" && tag !== size && !PLAYSTYLE.test(tag),
    ),
    abilities: abilities.filter((name) => !/ (Immunity|Resistance)$/.test(name)),
    immunities: abilities
      .filter((name) => name.endsWith(" Immunity"))
      .map((name) => name.replace(/ Immunity$/, "")),
    resistances: abilities
      .filter((name) => name.endsWith(" Resistance"))
      .map((name) => name.replace(/ Resistance$/, "")),
  };
}
